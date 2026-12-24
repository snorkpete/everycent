require 'rails_helper'

describe BudgetsController do
  render_views false

  before do
    @household = create(:household)
    ActsAsTenant.current_tenant = @household
  end

  describe '#index' do
    before :each do
      create(:budget, start_date: '2015-01-01')
      create(:budget, start_date: '2015-01-01')
      create(:budget, start_date: '2015-01-01')

    end

    context "when not logged in" do
      it 'has an unauthorized response' do
        get :index
        expect(response).to have_http_status(:unauthorized)
      end
    end

    context "when logged in" do
      before :each do
        @user = create(:user, household: @household)
        auth_request(@user)
      end

      it 'has a response of success' do
        get :index
        expect(response).to be_successful
      end

      it 'has 3 items in budgets assignment' do
        get :index
        expect(assigns(:budgets).size).to eq 3
      end
    end
  end

  describe '#show' do
    before :each do
      @budget = create(:budget, start_date: '2015-01-01')
      @user = create(:user, household: @household)
      auth_request(@user)
    end

    def add_allocation(spent:)
      allocation = create(:allocation, budget: @budget)
      create(:transaction, allocation_id: allocation.id, withdrawal_amount: spent, deposit_amount: 0)
      allocation
    end

    it 'returns what was spent on each allocation' do
      add_allocation(spent: 300)

      get :show, params: { id: @budget.id }

      expect(JSON.parse(response.body)['allocations'].first['spent']).to eq 300
    end

    it 'runs the same number of queries however many allocations there are' do
      add_allocation(spent: 1)
      few = count_queries { get :show, params: { id: @budget.id } }

      3.times { add_allocation(spent: 1) }
      many = count_queries { get :show, params: { id: @budget.id } }

      expect(many).to eq few
    end
  end

  describe "update" do
    before :each do
      @user = create(:user, household: @household)
      auth_request(@user)

      @budget = create(:budget)
      @bank_account = create(:bank_account)
      @allocation_category = create(:allocation_category)
      @income = create(:income, budget: @budget)
      @first_allocation = create(:allocation, budget: @budget)
      @second_allocation = create(:allocation, budget: @budget)
      #@budget.incomes.create(attributes_for(:income))
      #@budget.incomes.create(attributes_for(:income))

      @params = {"id"=>@budget.id.to_s, "name"=>"Jan 04 - Feb 03, 2015", "start_date"=>"2015-01-04", "end_date"=>"2015-02-03",
                 "incomes"=>[
                   {"id"=>@income.id.to_s, "name"=>"Primary Salary", "amount"=>15700, "budget_id"=>@budget.id,
                    "bank_account_id"=>@bank_account.id,
                    }
                  ],
                  "allocations"=>[
                    {"id"=>@first_allocation.id, "name"=>"Rent", "amount"=>200000, "budget_id"=>@budget.id,
                     "allocation_category_id"=>@allocation_category.id, "is_standing_order"=>0,
                     "bank_account_id"=>nil
                  }, {
                    "id"=>@second_allocation.id, "name"=>"Groceries", "amount"=>220000, "budget_id"=>@budget.id,
                    "allocation_category_id"=>@allocation_category.id, "is_standing_order"=>nil
                  }],
                  }

      @two_params ={"id"=>@budget.id.to_s, "name"=>"Jan 04 - Feb 03, 2015",
                    "start_date"=>"2015-01-04", "end_date"=>"2015-02-03",
                    "incomes"=>[{
                        "id"=>@income.id.to_s, "name"=>"Primary Salary", "amount"=>15700, "budget_id"=>@budget.id,
                        "bank_account_id"=>@bank_account.id,
                      }, {
                        "id"=>"", "name"=>"Second Salary", "amount"=>22000, "budget_id"=>@budget.id,
                        "bank_account_id"=>""

                    }],
                    "allocations"=>[
                      { "id"=>@first_allocation.id, "name"=>"Rent", "amount"=>200000,
                        "budget_id"=>@budget.id, "allocation_category_id"=>@allocation_category.id,
                        "allocation_type"=>"savings", "is_standing_order"=>0, "bank_account_id"=>nil,
                        "allocation_category"=>nil, "bank_account"=>nil},
                      {"id"=>@second_allocation.id, "name"=>"Groceries", "amount"=>220000, "budget_id"=>@budget.id, "allocation_category_id"=>@allocation_category.id,
                       "allocation_type"=>"expense", "is_standing_order"=>nil, "bank_account_id"=>nil,
                       "allocation_category"=>@allocation_category.id, "bank_account"=>nil}
                    ]}

      @deleted_params = {"id"=>@budget.id.to_s, "name"=>"Jan 04 - Feb 03, 2015",
                         "start_date"=>"2015-01-04", "end_date"=>"2015-02-03",
                         "incomes"=>[
                           {"id"=>@income.id.to_s, "name"=>"Primary Salary", "amount"=>15700, "budget_id"=>@budget.id,
                            "bank_account_id"=>@bank_account.id
                           },
                           {"id"=>"", "name"=>"Second Salary", "amount"=>22000, "budget_id"=>@budget.id,
                            "bank_account_id"=>"",
                            },
                            {"id"=>"", "name"=>"deleted", "amount"=>30000, "budget_id"=>@budget.id, "bank_account_id"=>"",
                             "deleted"=>true
                            }
                         ],
                         "allocations"=>[
                           {"id"=>@first_allocation.id, "name"=>"Rent", "amount"=>200000, "budget_id"=>@budget.id,
                            "allocation_category_id"=>@allocation_category.id, "is_standing_order"=>0
                           }, {
                             "id"=>@second_allocation.id, "name"=>"Groceries", "amount"=>220000, "budget_id"=>@budget.id,
                             "allocation_category_id"=>@allocation_category.id, "is_standing_order"=>nil,
                              "deleted" => true
                           }],
      }
    end

    it "updates each income" do
      put :update, params: @params
      expect(@budget.incomes.size).to eq 1
    end

    it "updates the attributes of the first income" do
      put :update, params: @params
      expect(@budget.incomes[0].name).to eq "Primary Salary"
    end

    context "when an income is deleted" do
      it "deletes the income from the budget" do
        put :update, params: @deleted_params
        expect(@budget.incomes.size).to eq 2
      end
    end


    it "updates each allocation" do
      put :update, params: @params
      expect(@budget.allocations.size).to eq 2
    end

    it "updates the attributes of the first allocation" do
      put :update, params: @params
      expect(@budget.allocations[0].name).to eq "Rent"
    end

    context "when an allocation is deleted" do
      it "deletes the income from the budget" do
        put :update, params: @deleted_params
        expect(@budget.allocations.size).to eq 1
      end
    end

    it "saves the weekly pacing flag on an allocation" do
      @params["allocations"][1]["is_cumulative"] = true
      put :update, params: @params
      expect(@second_allocation.reload.is_cumulative).to eq true
    end
  end

  describe "#weekly" do
    before :each do
      @user = create(:user, household: @household)
      auth_request(@user)

      @budget = create(:budget, start_date: Date.new(2019, 12, 25))
      @category = create(:allocation_category, name: 'Food')
      @groceries = create(:allocation, budget: @budget, allocation_category: @category,
                                       name: 'Groceries', amount: 6200, is_cumulative: true)
      create(:allocation, budget: @budget, name: 'Rent', is_cumulative: false)
      create(:transaction, allocation: @groceries, transaction_date: Date.new(2019, 12, 26),
                           withdrawal_amount: 300, deposit_amount: 0)
      create(:transaction, allocation: @groceries, transaction_date: Date.new(2019, 12, 30),
                           withdrawal_amount: 500, deposit_amount: 100)
    end

    def weekly_json
      get :weekly
      JSON.parse(response.body)
    end

    it "returns the current budget with its Saturday-to-Friday weeks" do
      body = weekly_json
      expect(body["id"]).to eq @budget.id
      expect(body["weeks"].first).to eq("start_date" => "2019-12-25", "end_date" => "2019-12-27", "days" => 3)
      expect(body["weeks"].size).to eq 5
    end

    it "returns only allocations flagged for weekly pacing" do
      expect(weekly_json["allocations"].map { |a| a["name"] }).to eq ["Groceries"]
    end

    it "returns each allocation's amount, category and spend per week" do
      allocation = weekly_json["allocations"].first
      expect(allocation["amount"]).to eq 6200
      expect(allocation["allocation_category_id"]).to eq @category.id
      expect(allocation["spent_by_week"]).to eq [300, 400, 0, 0, 0]
    end
  end

  describe "#copy" do
    it "calls Budget.copy with the id" do
      pending "not working - Budget.copy not being called"
      expect(Budget).to receive(:copy)
      put :copy, id: 5
    end

    it "returns the results of Budget.copy" do
    end

  end
end
