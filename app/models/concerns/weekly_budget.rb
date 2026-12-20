module WeeklyBudget
  extend ActiveSupport::Concern

  # Allocations flagged for weekly pacing (see knowledge-base/concepts/weekly-budget.md).
  # Budget and transactions are preloaded so spent_by_week doesn't query per allocation.
  def weekly_allocations
    allocations.where(is_cumulative: true).order(:name)
               .includes(:budget, :transactions)
  end

  # Splits the budget period into calendar weeks that run Saturday to Friday.
  # The first and last weeks are clipped to the budget's start and end dates,
  # so a budget has between 4 and 6 weeks.
  #
  # Returns an array of { start_date:, end_date:, days: } hashes.
  def weeks
    result = []
    week_start = start_date
    while week_start <= end_date
      week_end = [week_start.end_of_week(:saturday), end_date].min
      result << { start_date: week_start, end_date: week_end, days: (week_end - week_start).to_i + 1 }
      week_start = week_end + 1
    end
    result
  end
end
