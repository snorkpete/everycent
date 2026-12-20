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

require 'rails_helper'

describe SpecialEvent do
  before do
    @household = create(:household)
    ActsAsTenant.current_tenant = @household
  end

  it 'is valid with a name and default target' do
    event = build(:special_event)
    expect(event.valid?).to eq(true)
  end

  it 'is invalid without a name' do
    event = build(:special_event, name: nil)
    expect(event.valid?).to eq(false)
  end

  it 'is invalid without a start date' do
    event = build(:special_event, start_date: nil)
    expect(event.valid?).to eq(false)
  end

  it 'defaults the target to 0' do
    event = create(:special_event)
    expect(event.target_amount).to eq(0)
  end

  it 'is invalid with a negative target' do
    event = build(:special_event, target_amount: -1)
    expect(event.valid?).to eq(false)
  end

  it 'allows the same name in different households' do
    create(:special_event, name: 'Birthday Party')

    second_household = create(:household)
    ActsAsTenant.current_tenant = second_household

    event_for_second_household = create(:special_event, name: 'Birthday Party')
    expect(event_for_second_household).to be_valid
  end

  describe 'totals' do
    before do
      @event = create(:special_event, target_amount: 2000)
      @flights = create(:allocation, special_event: @event, amount: 1200)
      @hotel = create(:allocation, special_event: @event, amount: 500)
      create(:transaction, allocation_id: @flights.id, withdrawal_amount: 1100, deposit_amount: 0)
      create(:transaction, allocation_id: @hotel.id, withdrawal_amount: 600, deposit_amount: 0)
      create(:transaction, allocation_id: @hotel.id, withdrawal_amount: 0, deposit_amount: 50)
    end

    it 'allocated_amount sums the amounts of its allocations' do
      expect(@event.allocated_amount).to eq 1700
    end

    it 'spent_amount sums what was spent on its allocations' do
      expect(@event.spent_amount).to eq 1650
    end

    it 'spent_amount can go negative when refunds exceed spending' do
      create(:transaction, allocation_id: @hotel.id, withdrawal_amount: 0, deposit_amount: 5000)
      expect(@event.spent_amount).to be < 0
    end

    it 'totals are zero for an event with no allocations' do
      empty = create(:special_event)
      expect([empty.allocated_amount, empty.spent_amount]).to eq [0, 0]
    end
  end

  describe '.with_allocation_totals' do
    def make_event(allocation_count)
      event = create(:special_event)
      allocation_count.times do
        allocation = create(:allocation, special_event: event)
        create(:transaction, allocation_id: allocation.id, withdrawal_amount: 10, deposit_amount: 0)
      end
      event
    end

    def queries_to_render(relation)
      count_queries do
        relation.each do |event|
          event.allocated_amount
          event.spent_amount
          event.allocations_with_spent.each do |allocation|
            allocation.spent
            allocation.budget&.name
            allocation.allocation_category&.name
          end
        end
      end
    end

    it 'runs the same number of queries however many events and allocations there are' do
      make_event(1)
      few = queries_to_render(SpecialEvent.with_allocation_totals)

      make_event(3)
      make_event(2)
      many = queries_to_render(SpecialEvent.with_allocation_totals)

      expect(many).to eq few
    end

    it 'chains like any relation' do
      create(:special_event, name: 'B')
      event = create(:special_event, name: 'A')

      expect(SpecialEvent.with_allocation_totals.order(:name).map(&:name)).to eq %w[A B]
      expect(SpecialEvent.with_allocation_totals.find(event.id)).to eq event
    end

    it 'sets the totals for each event' do
      event = make_event(3)

      expect(SpecialEvent.with_allocation_totals.find(event.id).spent_amount).to eq 30
    end
  end

  describe '#assign_allocations' do
    before do
      @event = create(:special_event)
      @other_event = create(:special_event, name: 'Other Event')
      @free = create(:allocation, name: 'Free')
      @already_ours = create(:allocation, name: 'Ours', special_event: @event)
      @taken = create(:allocation, name: 'Taken', special_event: @other_event)
    end

    it 'sets the allocations for the event' do
      expect(@event.assign_allocations([@free.id, @already_ours.id])).to eq true
      expect(@event.reload.allocations).to contain_exactly(@free, @already_ours)
    end

    it 'unlinks allocations that are left out' do
      @event.assign_allocations([@free.id])
      expect(@already_ours.reload.special_event_id).to be_nil
    end

    it 'accepts an empty list' do
      expect(@event.assign_allocations([])).to eq true
      expect(@event.reload.allocations).to be_empty
    end

    it 'refuses allocations that belong to another event' do
      expect(@event.assign_allocations([@free.id, @taken.id])).to eq false
      expect(@event.errors[:allocations].first).to include('Taken')
    end

    it 'changes nothing when it refuses' do
      @event.assign_allocations([@free.id, @taken.id])

      expect(@taken.reload.special_event_id).to eq @other_event.id
      expect(@free.reload.special_event_id).to be_nil
      expect(@already_ours.reload.special_event_id).to eq @event.id
    end
  end

  describe '#destroy' do
    it 'unlinks its allocations instead of failing' do
      event = create(:special_event)
      allocation = create(:allocation, special_event: event)

      expect { event.destroy! }.to change(SpecialEvent, :count).by(-1)
      expect(allocation.reload.special_event_id).to be_nil
    end
  end
end
