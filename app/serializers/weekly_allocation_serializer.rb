class WeeklyAllocationSerializer < ActiveModel::Serializer
  type 'allocation'

  attributes :id, :name, :amount, :allocation_category_id

  # Net spend per budget week, in cents, aligned with the budget's `weeks`.
  attribute :spent_by_week do
    object.spent_by_week
  end
end
