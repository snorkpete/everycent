# == Schema Information
#
# Table name: budgets
#
#  id           :integer          not null, primary key
#  end_date     :date
#  name         :string
#  start_date   :date
#  status       :string           default("open")
#  created_at   :datetime         not null
#  updated_at   :datetime         not null
#  household_id :bigint
#
# Indexes
#
#  index_budgets_on_household_id  (household_id)
#  index_budgets_on_start_date    (start_date)
#
# Foreign Keys
#
#  fk_rails_...  (household_id => households.id) ON UPDATE => cascade
#

class Budget < ActiveRecord::Base
  include WeeklyBudget

  # force this model to always require scoping to a household
  acts_as_tenant :household

  has_many :incomes
  has_many :allocations

  validates :start_date, presence: true

  before_create :determine_dependent_fields

  def total_income
    incomes.sum(:amount)
  end

  def total_allocation
    allocations.sum(:amount)
  end

  def self.current
    self.where(status:'open').order(:start_date).first
  end

  def self.future
    self.includes(:incomes, :allocations).where(status:'open').order(:start_date)
  end

  def self.copy(budget_id)
    budget_to_copy = Budget.find(budget_id)
    budget_to_copy.copy
  end

  def self.mass_update(params)
    case params[:type]
    when 'income'
      return Income.mass_update(params)
    when 'allocation'
      return Allocation.mass_update(params)
    end
    false
  end

  def copy
    ActiveRecord::Base.transaction do
      new_budget = Budget.create(start_date: self.start_date.next_month)

      incomes.each do |income|
        new_budget.incomes << income.dup
      end

      allocations.each do |allocation|
        copied_allocation = allocation.dup
        # A special event is a one-off, so its allocations belong to one budget
        # only. Copies start without the link.
        copied_allocation.special_event_id = nil
        new_budget.allocations << copied_allocation
      end

      new_budget
    end
  end

  def self.close(budget_id)
    budget = Budget.find(budget_id)
    budget.close
  end

  def close
    ActiveRecord::Base.transaction do
      BankAccount.all.each do |bank_account|
        bank_account.update_balance(self.id, self.end_date)
        bank_account.add_brought_forward_transactions(self.start_date, self.end_date)
      end
      self.status = 'closed'
      save!
      self
    end
  end

  def self.reopen_last_budget
    ActiveRecord::Base.transaction do
      budget = Budget.where(status: 'closed').order(start_date: :desc).first
      budget.status = 'open'
      budget.save!

      BankAccount.all.each do |bank_account|
        transactions_before_budget = bank_account.transactions.where('transaction_date < ?', budget.start_date)
        bank_account.closing_balance = transactions_before_budget.sum('deposit_amount - withdrawal_amount') +
                                       (bank_account.opening_balance || 0)
        bank_account.closing_date = budget.start_date.yesterday
        bank_account.save!
        bank_account.remove_brought_forward_transactions(budget.start_date, budget.end_date)
      end

      budget
    end
  end

  protected

  def determine_dependent_fields
    determine_end_date
    determine_name
  end

  # end date is always one day before the current day in the next month
  def determine_end_date
    self.end_date = start_date.next_month.yesterday
  end

  # converts name to 'Jan 01 - Jan 31, 2015'  style
  def determine_name
    self.name = "#{start_date.strftime('%b %d')} - #{end_date.strftime('%b %d, %Y')}"
  end

end
