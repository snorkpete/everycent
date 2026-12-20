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
    @special_events = SpecialEvent.load_with_totals(SpecialEvent.order(Arel.sql('start_date DESC NULLS LAST')))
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
    if @special_event.update(special_event_params)
      render json: reload_with_totals(@special_event), serializer: SpecialEventSerializer
    else
      respond_with(@special_event, SpecialEventSerializer)
    end
  end

  def destroy
    @special_event.destroy
    respond_with(@special_event, SpecialEventSerializer)
  end

  def allocations
    if @special_event.assign_allocations(allocation_ids_param)
      render json: reload_with_totals(@special_event), serializer: SpecialEventSerializer
    else
      render json: @special_event.errors, status: :unprocessable_entity
    end
  end

  private

  def set_special_event
    @special_event = reload_with_totals(params[:id])
  end

  def reload_with_totals(id)
    SpecialEvent.load_with_totals(SpecialEvent.where(id: id)).first ||
      raise(ActiveRecord::RecordNotFound)
  end

  def special_event_params
    params.fetch(:special_event, {}).permit(:name, :target_amount, :start_date)
  end

  def allocation_ids_param
    params.require(:special_event).permit(allocation_ids: []).fetch(:allocation_ids, [])
  end
end
