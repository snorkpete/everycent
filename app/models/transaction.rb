# == Schema Information
#
# Table name: transactions
#
#  id                      :integer          not null, primary key
#  bank_ref                :string
#  brought_forward_status  :string
#  camt_imported           :boolean          default(FALSE)
#  deposit_amount          :integer          default(0)
#  description             :string
#  is_manual_adjustment    :boolean          default(FALSE)
#  payee_code              :string
#  payee_name              :string
#  status                  :string
#  transaction_date        :date
#  withdrawal_amount       :integer          default(0)
#  created_at              :datetime         not null
#  updated_at              :datetime         not null
#  allocation_id           :integer
#  bank_account_id         :integer
#  budget_id               :integer
#  household_id            :bigint
#  payee_id                :integer
#  sink_fund_allocation_id :integer
#  transfer_account_id     :bigint
#
# Indexes
#
#  index_transactions_on_allocation_id                 (allocation_id)
#  index_transactions_on_bank_account_id               (bank_account_id)
#  index_transactions_on_bank_account_id_and_bank_ref  (bank_account_id,bank_ref) UNIQUE
#  index_transactions_on_budget_id                     (budget_id)
#  index_transactions_on_household_id                  (household_id)
#  index_transactions_on_transaction_date              (transaction_date)
#  index_transactions_on_transfer_account_id           (transfer_account_id)
#
# Foreign Keys
#
#  fk_rails_...  (household_id => households.id) ON UPDATE => cascade
#  fk_rails_...  (transfer_account_id => bank_accounts.id) ON DELETE => nullify
#

class Transaction < ApplicationRecord

  # force this model to always require scoping to a household
  acts_as_tenant :household
  belongs_to :allocation, optional: true
  belongs_to :bank_account
  belongs_to :sink_fund_allocation, optional: true
  belongs_to :budget, optional: true
  # The other household account in a transfer between two of our own accounts.
  belongs_to :transfer_account, class_name: 'BankAccount', optional: true

  validate :transfer_account_in_household, if: :transfer_account_id?

  before_save :check_status
  before_save :assign_budget_id
  before_create :assign_bank_ref
  before_create :assign_payee_name

  def self.preloaded
    includes({ allocation: :allocation_category }, { bank_account: :institution } )
  end

  def self.for_budget_and_bank(budget_id, bank_account_id)

    # find the budget
    budget = Budget.find_by_id(budget_id)
    return Transaction.none if budget.nil?

    Transaction.where('bank_account_id = ?', bank_account_id)
               .where('transaction_date >= ? and transaction_date <= ?',budget.start_date, budget.end_date)
  end

  def self.by_allocation(allocation_id)
    Transaction.where('allocation_id = ?', allocation_id)
  end

  def self.by_sink_fund_allocation(allocation_id)
    Transaction.where('sink_fund_allocation_id = ?', allocation_id)
  end

  def self.by_credit_card(bank_account_id)
    credit_card = BankAccount.where(id: bank_account_id).first
    return Transaction.none if credit_card.nil? || !credit_card.credit_card?

    start = credit_card.previous_period_statement_start
    credit_card.transactions.between(start, Date.today)
  end

  def self.between(start_date, end_date)
     where('transaction_date >= ? and transaction_date <= ?', start_date, end_date)
  end

  def self.unpaid
    where(status: 'unpaid')
  end

  def self.update_with_params(params)
    ActiveRecord::Base.transaction do
      sink_fund = BankAccount.sink_funds.where(id: params[:bank_account_id]).includes(:sink_fund_allocations).first

      Transaction.for_budget_and_bank(params[:budget_id], params[:bank_account_id]).delete_all

      if params[:transactions]
        params[:transactions].each do |transaction_params|
          transaction_params[:bank_account_id] = params[:bank_account_id]

          Transaction.create!(transaction_params.except(:id))
        end
      end

      Transaction.for_budget_and_bank(params[:budget_id], params[:bank_account_id])
    end
  end

  def paid
    return status == 'paid'
  end

  def check_status
    return true if status.present?

    if bank_account && bank_account.account_type == 'credit_card' && withdrawal?
      self.status = 'unpaid'
    else
      self.status = 'paid'
    end
  end

  def assign_bank_ref
    return if bank_ref.present?

    self.bank_ref = "MAN-#{SecureRandom.hex(8)}"
  end

  # Populate payee_name from the description at creation time (import + manual),
  # unless one was explicitly provided. Mirrors the historical PayeeBackfill via
  # the shared PayeeNameResolver. Update paths are untouched (before_create only).
  def assign_payee_name
    return if payee_name.present?

    # outcome is ignored here — :cleared and :no_extractor both mean "leave nil"
    _outcome, name = PayeeNameResolver.call(self)
    self.payee_name = name
  end

  def assign_budget_id
    return unless will_save_change_to_transaction_date?

    if transaction_date.blank?
      self.budget_id = nil
      return
    end

    # Date-range scoped to the record's own household: require_tenant is false, so
    # acts_as_tenant won't scope this if no tenant is set, and this is a range query
    # (a different budget per household), not a globally-unique id lookup.
    self.budget_id = Budget
      .where(household_id: household_id)
      .where('start_date <= :d AND end_date >= :d', d: transaction_date)
      .order(:start_date)
      .pick(:id)
  end

  def to_brought_forward_version(brought_forward_date)
    new_transaction = dup
    new_transaction.description = "#{description} (B/F)"
    new_transaction.transaction_date = brought_forward_date
    new_transaction.status = 'unpaid'
    new_transaction.brought_forward_status = 'added'
    new_transaction.bank_ref = nil
    # don't copy payee name - let PayeeTransferDetector determine the value
    new_transaction.payee_name = nil
    # clear so before_save :assign_budget_id recomputes for the new date
    new_transaction.budget_id = nil
    new_transaction
  end

  def transfer?
    transfer_account_id.present?
  end

  # Compares households explicitly: with no tenant set (console, rake), the association
  # isn't tenant-scoped, so it would happily load another household's account.
  def transfer_account_in_household
    return if transfer_account&.household_id == household_id

    errors.add(:transfer_account, "must be one of this household's accounts")
  end

  def net_amount
    deposit = deposit_amount || 0
    withdrawal = withdrawal_amount || 0
    deposit - withdrawal
  end

  def deposit?
    net_amount > 0
  end

  def withdrawal?
    net_amount <= 0
  end
end
