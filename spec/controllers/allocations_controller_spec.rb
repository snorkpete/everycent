require 'rails_helper'

describe AllocationsController do
  render_views false

  before do
    @household = create(:household)
    ActsAsTenant.current_tenant = @household
    @budget = create(:budget)
    # Shared so the query-count test isolates spent: the bank account serializer
    # runs its own balance query per account (a separate, known issue).
    @bank_account = create(:bank_account)
    @user = create(:user, household: @household)
    auth_request(@user)
  end

  def add_allocation(spent:, special_event: nil)
    allocation = create(:allocation, budget: @budget, bank_account: @bank_account, special_event: special_event)
    create(:transaction, allocation_id: allocation.id, withdrawal_amount: spent, deposit_amount: 0)
    allocation
  end

  describe '#index' do
    it 'returns what was spent on each allocation' do
      allocation = add_allocation(spent: 750)

      get :index, params: { budget_id: @budget.id }

      body = JSON.parse(response.body)
      expect(body.first['id']).to eq allocation.id
      expect(body.first['spent']).to eq 750
    end

    it "returns each allocation's special event id" do
      event = create(:special_event)
      add_allocation(spent: 1, special_event: event)

      get :index, params: { budget_id: @budget.id }

      expect(JSON.parse(response.body).first['special_event_id']).to eq event.id
    end

    it 'runs the same number of queries however many allocations there are' do
      add_allocation(spent: 1)
      few = count_queries { get :index, params: { budget_id: @budget.id } }

      3.times { add_allocation(spent: 1) }
      many = count_queries { get :index, params: { budget_id: @budget.id } }

      expect(many).to eq few
    end
  end
end
