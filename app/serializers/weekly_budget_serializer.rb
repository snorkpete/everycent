class WeeklyBudgetSerializer < ActiveModel::Serializer
  type 'budget'

  attributes :id, :name, :start_date, :end_date, :weeks

  # Only allocations flagged for weekly pacing (see Budget#weekly_allocations).
  has_many :weekly_allocations, key: :allocations, serializer: WeeklyAllocationSerializer
end
