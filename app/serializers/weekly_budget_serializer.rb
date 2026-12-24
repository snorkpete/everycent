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
class WeeklyBudgetSerializer < ActiveModel::Serializer
  type 'budget'

  attributes :id, :name, :start_date, :end_date, :weeks

  # Only allocations flagged for weekly pacing (see Budget#weekly_allocations).
  has_many :weekly_allocations, key: :allocations, serializer: WeeklyAllocationSerializer
end
