# Counts the SQL statements a block runs, ignoring schema lookups,
# transaction bookkeeping and query-cache hits. Use it to pin down that a
# code path runs a fixed number of queries no matter how many records it
# handles (i.e. no N+1).
module QueryCounter
  IGNORED_NAMES = %w[SCHEMA TRANSACTION CACHE].freeze

  def count_queries(&block)
    count = 0
    counter = lambda do |*, payload|
      next if payload[:cached] || IGNORED_NAMES.include?(payload[:name])
      next if payload[:sql].match?(/\A\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE)/i)

      count += 1
    end
    ActiveSupport::Notifications.subscribed(counter, 'sql.active_record', &block)
    count
  end
end

RSpec.configure do |config|
  config.include QueryCounter
end
