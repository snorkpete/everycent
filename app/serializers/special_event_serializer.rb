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

class SpecialEventSerializer < ActiveModel::Serializer
  type 'special_event'

  attributes :id, :name, :target_amount, :allocated_amount, :spent_amount, :start_date

  has_many :allocations_with_spent, key: :allocations, serializer: SpecialEventAllocationSerializer
end
