# Special events stored two totals: budget_amount (typed in by the user) and
# actual_amount (a copy of what was spent, saved by the screen and often stale).
# The typed-in figure is kept and renamed to target_amount; spent and allocated
# totals are now worked out from the event's allocations on every read.
class ReplaceSpecialEventCachedTotals < ActiveRecord::Migration[7.1]
  def change
    rename_column :special_events, :budget_amount, :target_amount
    remove_column :special_events, :actual_amount, :integer, default: 0, null: false
  end
end
