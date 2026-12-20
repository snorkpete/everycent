class SpecialEventsController < ApplicationController
  # Find the current household to use for household scoping
  # This 3 lines should be present in every controller (except the User controller)
  set_current_tenant_through_filter
  before_action do
    set_current_tenant current_household
  end

  before_action :set_special_event, only: [:show, :update, :destroy, :allocations]

  respond_to :json

  def index
    @special_events = SpecialEvent.with_allocation_totals.order(start_date: :desc)
    respond_with(@special_events, SpecialEventSerializer)
  end

  def show
    respond_with(@special_event, SpecialEventSerializer)
  end

  def create
    @special_event = SpecialEvent.new(special_event_params)
    @special_event.save
    respond_with(@special_event, SpecialEventSerializer)
  end

  def update
    @special_event.update(special_event_params)
    respond_with(@special_event, SpecialEventSerializer)
  end

  def destroy
    @special_event.destroy
    respond_with(@special_event, SpecialEventSerializer)
  end

  def allocations
    if @special_event.assign_allocations(allocations_params.fetch(:allocation_ids))
      # Read the event again so the response has the new totals: they come from
      # a database query, so the event already in memory doesn't see the change.
      respond_with(SpecialEvent.with_allocation_totals.find(@special_event.id), SpecialEventSerializer)
    else
      render json: @special_event.errors, status: :unprocessable_entity
    end
  end

  private

  def set_special_event
    @special_event = SpecialEvent.with_allocation_totals.find(params[:id])
  end

  def special_event_params
    params.fetch(:special_event, {}).permit(:name, :target_amount, :start_date)
  end

  def allocations_params
    params.require(:special_event).permit(allocation_ids: [])
  end
end
