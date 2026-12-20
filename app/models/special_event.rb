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

  validates :name, presence: true
  validates :target_amount, presence: true, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  # Loads the events with everything the event screens show (allocations with
  # their budget, category and spent) in a fixed number of queries, however
  # many events and allocations there are. Returns an array.
  def self.load_with_totals(relation = all)
    events = relation.preload(allocations: [:budget, :allocation_category]).to_a
    Allocation.preload_spent(events.flat_map(&:allocations))
    events
  end

  # Total budgeted on the event's allocations. Compare with target_amount (the
  # figure typed in for the event) to see how much is not yet allocated.
  def allocated_amount
    allocations.sum { |allocation| allocation.amount.to_i }
  end

  # Net spent on the event's allocations. Negative when refunds exceed spending.
  def spent_amount
    allocations.sum(&:spent)
  end

  # Replaces the event's allocations. An allocation can only belong to one
  # event, so this refuses (changing nothing) if any of them is already in
  # another event, rather than quietly moving it.
  def assign_allocations(allocation_ids)
    ids = Array(allocation_ids).compact_blank.map(&:to_i)
    taken = Allocation.where(id: ids)
                      .where.not(special_event_id: [nil, id])
                      .includes(:special_event)
    if taken.any?
      list = taken.map { |allocation| "#{allocation.name} (#{allocation.special_event.name})" }.join(', ')
      errors.add(:allocations, "already belong to another special event: #{list}")
      return false
    end

    transaction { self.allocation_ids = ids }
    true
  end
end
