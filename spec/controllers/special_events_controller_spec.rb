require 'rails_helper'

RSpec.describe SpecialEventsController, type: :controller do
  render_views false

  before do
    @household = create(:household)
    ActsAsTenant.current_tenant = @household
  end

  describe '#index' do
    before :each do
      create(:special_event, name: 'Birthday Party')
      create(:special_event, name: 'Wedding')
      create(:special_event, name: 'Holiday')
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

      it 'has 3 items in special_events assignment' do
        get :index
        expect(assigns(:special_events).size).to eq 3
      end

      it 'returns the target, allocated and spent totals for each event' do
        event = create(:special_event, name: 'Trip', target_amount: 5000)
        allocation = create(:allocation, special_event: event, amount: 4000)
        create(:transaction, allocation_id: allocation.id, withdrawal_amount: 3500, deposit_amount: 0)

        get :index

        trip = JSON.parse(response.body).find { |e| e['name'] == 'Trip' }
        expect(trip).to include('target_amount' => 5000, 'allocated_amount' => 4000, 'spent_amount' => 3500)
        expect(trip).not_to have_key('actual_amount')
        expect(trip).not_to have_key('budget_amount')
      end

      it 'runs the same number of queries however many events and allocations there are' do
        add_event = lambda do |allocation_count|
          event = create(:special_event)
          allocation_count.times do
            allocation = create(:allocation, special_event: event)
            create(:transaction, allocation_id: allocation.id, withdrawal_amount: 10, deposit_amount: 0)
          end
        end

        add_event.call(1)
        few = count_queries { get :index }

        add_event.call(3)
        add_event.call(2)
        many = count_queries { get :index }

        expect(many).to eq few
      end
    end
  end

  describe '#show' do
    before :each do
      @special_event = create(:special_event, name: 'Birthday Party')
    end

    context "when not logged in" do
      it 'has an unauthorized response' do
        get :show, params: { id: @special_event.id }
        expect(response).to have_http_status(:unauthorized)
      end
    end

    context "when logged in" do
      before :each do
        @user = create(:user, household: @household)
        auth_request(@user)
      end

      it 'has a response of success' do
        get :show, params: { id: @special_event.id }
        expect(response).to be_successful
      end

      it 'assigns the correct special event' do
        get :show, params: { id: @special_event.id }
        expect(assigns(:special_event)).to eq @special_event
      end
    end
  end

  describe '#create' do
    context "when not logged in" do
      it 'has an unauthorized response' do
        post :create, params: { special_event: { name: 'New Event', target_amount: 1000, start_date: '2026-07-01' } }
        expect(response).to have_http_status(:unauthorized)
      end
    end

    context "when logged in" do
      before :each do
        @user = create(:user, household: @household)
        auth_request(@user)
      end

      it 'creates a new special event' do
        expect {
          post :create, params: { special_event: { name: 'New Event', target_amount: 1000, start_date: '2026-07-01' } }
        }.to change(SpecialEvent, :count).by(1)
      end

      it 'has a response of success' do
        post :create, params: { special_event: { name: 'New Event', target_amount: 1000, start_date: '2026-07-01' } }
        expect(response).to be_successful
      end

      it 'refuses an event without a start date' do
        post :create, params: { special_event: { name: 'New Event', target_amount: 1000 } }
        expect(response).to have_http_status(:unprocessable_entity)
      end

      it 'saves the target' do
        post :create, params: { special_event: { name: 'New Event', target_amount: 1000, start_date: '2026-07-01' } }
        expect(SpecialEvent.last.target_amount).to eq 1000
      end
    end
  end

  describe '#update' do
    before :each do
      @special_event = create(:special_event, name: 'Birthday Party')
    end

    context "when not logged in" do
      it 'has an unauthorized response' do
        put :update, params: { id: @special_event.id, special_event: { name: 'Updated Event' } }
        expect(response).to have_http_status(:unauthorized)
      end
    end

    context "when logged in" do
      before :each do
        @user = create(:user, household: @household)
        auth_request(@user)
      end

      it 'updates the special event' do
        put :update, params: { id: @special_event.id, special_event: { name: 'Updated Event' } }
        @special_event.reload
        expect(@special_event.name).to eq 'Updated Event'
      end

      it 'has a response of success' do
        put :update, params: { id: @special_event.id, special_event: { name: 'Updated Event' } }
        expect(response).to be_successful
      end
    end
  end

  describe '#destroy' do
    before :each do
      @special_event = create(:special_event, name: 'Birthday Party')
    end

    context "when not logged in" do
      it 'has an unauthorized response' do
        delete :destroy, params: { id: @special_event.id }
        expect(response).to have_http_status(:unauthorized)
      end
    end

    context "when logged in" do
      before :each do
        @user = create(:user, household: @household)
        auth_request(@user)
      end

      it 'destroys a special event that has allocations, unlinking them' do
        allocation = create(:allocation, special_event: @special_event)

        delete :destroy, params: { id: @special_event.id }

        expect(response).to be_successful
        expect(SpecialEvent.exists?(@special_event.id)).to eq false
        expect(allocation.reload.special_event_id).to be_nil
      end

      it 'destroys the special event' do
        expect {
          delete :destroy, params: { id: @special_event.id }
        }.to change(SpecialEvent, :count).by(-1)
      end

      it 'has a response of success' do
        delete :destroy, params: { id: @special_event.id }
        expect(response).to be_successful
      end
    end
  end

  describe '#allocations' do
    before :each do
      @special_event = create(:special_event, name: 'Birthday Party')
      @other_event = create(:special_event, name: 'Wedding')
      @free = create(:allocation, name: 'Cake')
      @taken = create(:allocation, name: 'Venue', special_event: @other_event)
    end

    context "when not logged in" do
      it 'has an unauthorized response' do
        put :allocations, params: { id: @special_event.id, special_event: { allocation_ids: [@free.id] } }
        expect(response).to have_http_status(:unauthorized)
      end
    end

    context "when logged in" do
      before :each do
        @user = create(:user, household: @household)
        auth_request(@user)
      end

      it 'assigns the allocations and returns the updated totals' do
        create(:transaction, allocation_id: @free.id, withdrawal_amount: 200, deposit_amount: 0)

        put :allocations, params: { id: @special_event.id, special_event: { allocation_ids: [@free.id] } }

        expect(response).to be_successful
        expect(@free.reload.special_event_id).to eq @special_event.id
        body = JSON.parse(response.body)
        expect(body['spent_amount']).to eq 200
        expect(body['allocations'].map { |a| a['id'] }).to eq [@free.id]
      end

      it 'clears the allocations when given an empty list' do
        @free.update!(special_event: @special_event)

        put :allocations, params: { id: @special_event.id, special_event: { allocation_ids: [] } }, as: :json

        expect(response).to be_successful
        expect(@free.reload.special_event_id).to be_nil
      end

      it 'rejects the request, changing nothing, when allocation_ids is missing' do
        @free.update!(special_event: @special_event)

        # Rails answers ParameterMissing with a 400; controller specs see the raw error.
        expect {
          put :allocations, params: { id: @special_event.id, special_event: { name: 'ignored' } }
        }.to raise_error(ActionController::ParameterMissing)
        expect(@free.reload.special_event_id).to eq @special_event.id
      end

      it 'refuses allocations that belong to another event' do
        put :allocations, params: { id: @special_event.id, special_event: { allocation_ids: [@free.id, @taken.id] } }

        expect(response).to have_http_status(:unprocessable_entity)
        expect(@taken.reload.special_event_id).to eq @other_event.id
        expect(@free.reload.special_event_id).to be_nil
      end
    end
  end
end
