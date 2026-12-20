# == Schema Information
#
# Table name: allocations
#
#  id                     :integer          not null, primary key
#  allocation_class       :string           default("want"), not null
#  allocation_type        :string
#  amount                 :integer          default(0), not null
#  comment                :string
#  is_cumulative          :boolean          default(FALSE)
#  is_fixed_amount        :boolean          default(FALSE)
#  is_standing_order      :boolean
#  name                   :string
#  created_at             :datetime         not null
#  updated_at             :datetime         not null
#  allocation_category_id :integer
#  bank_account_id        :integer
#  budget_id              :integer
#  household_id           :bigint
#  special_event_id       :bigint
#
# Indexes
#
#  index_allocations_on_allocation_category_id  (allocation_category_id)
#  index_allocations_on_bank_account_id         (bank_account_id)
#  index_allocations_on_budget_id               (budget_id)
#  index_allocations_on_household_id            (household_id)
#  index_allocations_on_name                    (name)
#  index_allocations_on_special_event_id        (special_event_id)
#
# Foreign Keys
#
#  fk_rails_...  (household_id => households.id) ON UPDATE => cascade
#  fk_rails_...  (special_event_id => special_events.id)
#

class Allocation < ApplicationRecord
  ALLOCATION_CLASSES = %w[need want savings bookkeeping].freeze

  # Allocations budgeted at or below this threshold are 0.01-style placeholders —
  # the expense exists but is funded from sink funds, not this month's income.
  PLACEHOLDER_MAX_CENTS = 10

  include CumulativeAllocation

  # force this model to always require scoping to a household
  acts_as_tenant :household

  belongs_to :budget
  belongs_to :allocation_category
  belongs_to :bank_account, optional: true
  belongs_to :special_event, optional: true

  has_many :transactions

  # Adds a spent_total column (a subquery), so a list of allocations gets
  # spent in the same query instead of one SUM per allocation (see #spent).
  # Rails has no built-in way to preload a sum. Don't call .count on this:
  # Rails puts the whole select list inside COUNT().
  scope :with_spent, lambda {
    spent = Transaction.where(Transaction.arel_table[:allocation_id].eq(arel_table[:id]))
                       .select('COALESCE(SUM(withdrawal_amount - deposit_amount), 0)')
    select(arel_table[Arel.star], spent.arel.as('spent_total'))
  }

  validates :amount, numericality: { only_integer: true }
  validates :allocation_class, inclusion: { in: ALLOCATION_CLASSES, message: 'is not a valid allocation class' }

  before_validation :default_allocation_class_from_category
  before_save :fix_name
  before_save :clear_bank_account_if_not_standing_order

  def self.update_from_params(params)
    result = []

    params.each do |param|
      param = ActiveSupport::HashWithIndifferentAccess.new(param)
      allocation = update_one_from_params(param)

      result << allocation unless allocation.nil?
    end

    result
  end

  def self.update_one_from_params(param)
    id = param.fetch(:id, 0).to_i

    if id == 0
      return nil if param[:deleted]
      return Allocation.create(param.except(:id, :deleted))
    end

    allocation = Allocation.find(id)

    if param[:deleted]
      allocation.destroy
      return nil
    end

    allocation.update(param.except(:deleted))
    allocation
  end

  MONTH_CODES = %w[Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec].freeze
  MONTH_SUFFIX_PATTERN =
    "\\s*\\((#{MONTH_CODES.join('|')})" \
    "(\\s*[+,&]\\s*(#{MONTH_CODES.join('|')}))*" \
    "(\\s+\\d{4})?\\)\\s*$".freeze

  # SQL fragment that strips trailing month-code suffixes — e.g. "(Feb)",
  # "(Oct+Mar)", "(Jan, Apr, Jul)", "(Feb & Mar)", "(Feb 2024)" — from an
  # allocation name column so annual-billing variants group together.
  # Other parenthetical markers like "(SF)" are left untouched. Caller
  # passes the qualified column name; must not be user input.
  def self.canonical_name_sql(column)
    "REGEXP_REPLACE(#{column}, '#{MONTH_SUFFIX_PATTERN}', '', 'i')"
  end

  # Allocations budgeted at or below PLACEHOLDER_MAX_CENTS are 0.01-style
  # placeholders — the expense exists but is funded from sink funds, not
  # this month's income. Spending against them is by design, not overspend.
  def self.non_placeholder_amount_sql(column)
    "#{column} > #{PLACEHOLDER_MAX_CENTS}"
  end

  def self.mass_update(params)
    return false if params[:name].blank?

    ActiveRecord::Base.transaction do
      params[:amounts].each do |amount_data|
        if amount_data[:id] == 0
          if amount_data[:amount] != 0
            attrs = {
              name: params[:name],
              amount: amount_data[:amount],
              budget_id: amount_data[:budget_id],
              allocation_category_id: params[:allocation_category_id]
            }
            attrs[:is_fixed_amount] = amount_data[:is_fixed_amount] unless amount_data[:is_fixed_amount].nil?
            Allocation.create(attrs)
          end
          next
        end

        allocation = Allocation.find_by(id: amount_data[:id])
        next unless allocation

        if amount_data[:amount] == 0
          allocation.destroy
        else
          attrs = { name: params[:name], amount: amount_data[:amount] }
          attrs[:is_fixed_amount] = amount_data[:is_fixed_amount] unless amount_data[:is_fixed_amount].nil?
          allocation.update(attrs)
        end
      end

      true
    end
  end

  # Net of withdrawals minus deposits. Uses the total from .with_spent when the
  # allocation was loaded through it, otherwise runs a SUM for this allocation.
  def spent
    return spent_total if has_attribute?(:spent_total)

    transactions.sum('withdrawal_amount - deposit_amount')
  end

  def remaining
    amount - spent
  end

  protected
  def fix_name
    #return if self.name.nil?
    #self.name = name.titleize
  end

  def clear_bank_account_if_not_standing_order
    self.bank_account_id = nil unless is_standing_order?
  end

  BUDGET_ROLE_TO_ALLOCATION_CLASS = {
    'savings' => 'savings',
    'transfer' => 'bookkeeping',
  }.freeze

  def default_allocation_class_from_category
    return if allocation_class.present?

    self.allocation_class = BUDGET_ROLE_TO_ALLOCATION_CLASS.fetch(
      allocation_category&.budget_role, 'want'
    )
  end
end
