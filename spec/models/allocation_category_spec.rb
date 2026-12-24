# == Schema Information
#
# Table name: allocation_categories
#
#  id           :integer          not null, primary key
#  budget_role  :string           default("spending"), not null
#  name         :string           not null
#  percentage   :integer
#  created_at   :datetime         not null
#  updated_at   :datetime         not null
#  household_id :bigint
#
# Indexes
#
#  index_allocation_categories_on_household_id  (household_id)
#
# Foreign Keys
#
#  fk_rails_...  (household_id => households.id) ON UPDATE => cascade
#

require 'rails_helper'

describe AllocationCategory do
  before do
    @household = create(:household)
    ActsAsTenant.current_tenant = @household
  end
  it 'is valid with a name' do
    category = build(:allocation_category)
    expect(category.valid?).to eq(true)
  end

  it 'is invalid without a name' do
    category = build(:allocation_category, name: nil)
    expect(category.valid?).to eq(false)
  end

  it 'uppercases the first letter of its name' do
    pending "not yet implemented"
    category = create(:allocation_category, name: 'food')
    expect(category.name).to eq('Food')
  end

  it 'is valid with a recognised budget_role' do
    category = build(:allocation_category, budget_role: 'transfer')
    expect(category).to be_valid
  end

  it 'is invalid with an unrecognised budget_role' do
    category = build(:allocation_category, budget_role: 'nonsense')
    expect(category).not_to be_valid
    expect(category.errors[:budget_role]).to include('is not a valid budget role')
  end

  it 'is unique per household' do
    food_for_first_household = create(:allocation_category, name: 'food')

    second_household = create(:household)
    ActsAsTenant.current_tenant = second_household

    food_for_second_household = create(:allocation_category, name: 'food')
    expect(food_for_second_household).to be_valid
  end
end
