# == Schema Information
#
# Table name: special_events
#
#  id            :bigint           not null, primary key
#  name          :string
#  start_date    :date
#  target_amount :integer          default(0), not null
#  created_at    :datetime         not null
#  updated_at    :datetime         not null
#  household_id  :bigint           not null
#
# Indexes
#
#  index_special_events_on_household_id  (household_id)
#
# Foreign Keys
#
#  fk_rails_...  (household_id => households.id)
#

class SpecialEvent < ApplicationRecord
  # force this model to always require scoping to a household
  acts_as_tenant :household

  has_many :allocations, dependent: :nullify

  # The same allocations, loaded with spent worked out in SQL: for listing them
  # and adding up the totals. Change membership through `allocations`.
  has_many :allocations_with_spent, -> { with_spent }, class_name: 'Allocation'

  validates :name, presence: true
  validates :start_date, presence: true
  validates :target_amount, presence: true, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  # Everything the event screens show, in a fixed number of queries however
  # many events and allocations there are.
  scope :with_allocation_totals, -> { preload(allocations_with_spent: [:budget, :allocation_category]) }

  # Total budgeted on the event's allocations. Compare with target_amount (the
  # figure typed in for the event) to see how much is not yet allocated.
  def allocated_amount
    allocations_with_spent.sum { |allocation| allocation.amount.to_i }
  end

  # Net spent on the event's allocations. Negative when refunds exceed spending.
  def spent_amount
    allocations_with_spent.sum(&:spent)
  end

  # An allocation belongs to at most one event. `allocation_ids=` saves the
  # moment it's assigned, before validations run, so this is checked first.
  def assign_allocations(allocation_ids)
    taken = Allocation.where(id: allocation_ids).where.not(special_event_id: [nil, id])
    if taken.exists?
      errors.add(:allocations, "already belong to another special event: #{taken.pluck(:name).join(', ')}")
      return false
    end

    update(allocation_ids: allocation_ids)
  end
end
