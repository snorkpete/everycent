module CumulativeAllocation
  extend ActiveSupport::Concern

  # Net spend (withdrawals minus deposits, in cents) for each of the given weeks,
  # matched by transaction date. Iterates the transactions association in Ruby,
  # so preload it (includes(:transactions)) when calling this for many allocations.
  def spent_by_week(weeks = budget.weeks)
    weeks.map do |week|
      transactions
        .select { |transaction| transaction.transaction_date.between?(week[:start_date], week[:end_date]) }
        .sum { |transaction| transaction.withdrawal_amount.to_i - transaction.deposit_amount.to_i }
    end
  end
end
