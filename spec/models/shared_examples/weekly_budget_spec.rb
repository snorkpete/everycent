
shared_examples_for "WeeklyBudget" do

  describe "#WeeklyBudget" do
    describe "#weeks" do
      def week(start_date, end_date, days)
        { start_date: Date.parse(start_date), end_date: Date.parse(end_date), days: days }
      end

      context "when the budget starts mid-week (Wednesday)" do
        let(:budget) { build(:budget, start_date: Date.new(2019, 12, 25), end_date: Date.new(2020, 1, 24)) }

        it "clips the first week to the budget start and runs the rest Saturday to Friday" do
          expect(budget.weeks).to eq [
            week('2019-12-25', '2019-12-27', 3),
            week('2019-12-28', '2020-01-03', 7),
            week('2020-01-04', '2020-01-10', 7),
            week('2020-01-11', '2020-01-17', 7),
            week('2020-01-18', '2020-01-24', 7),
          ]
        end
      end

      context "when the budget starts on a Friday" do
        let(:budget) { build(:budget, start_date: Date.new(2026, 1, 23), end_date: Date.new(2026, 2, 22)) }

        it "has six weeks, with a one-day first week and a clipped last week" do
          expect(budget.weeks).to eq [
            week('2026-01-23', '2026-01-23', 1),
            week('2026-01-24', '2026-01-30', 7),
            week('2026-01-31', '2026-02-06', 7),
            week('2026-02-07', '2026-02-13', 7),
            week('2026-02-14', '2026-02-20', 7),
            week('2026-02-21', '2026-02-22', 2),
          ]
        end
      end

      context "when a 28-day budget starts on a Saturday" do
        let(:budget) { build(:budget, start_date: Date.new(2026, 2, 7), end_date: Date.new(2026, 3, 6)) }

        it "has exactly four full weeks" do
          expect(budget.weeks.map { |w| w[:days] }).to eq [7, 7, 7, 7]
        end
      end

      it "covers every day of the budget exactly once" do
        budget = build(:budget, start_date: Date.new(2026, 11, 25), end_date: Date.new(2026, 12, 24))
        expect(budget.weeks.sum { |w| w[:days] }).to eq 30
        expect(budget.weeks.first[:start_date]).to eq budget.start_date
        expect(budget.weeks.last[:end_date]).to eq budget.end_date
      end
    end

    describe "#weekly_allocations" do
      it "returns only allocations flagged as cumulative, ordered by name" do
        budget = create(:budget, start_date: Date.new(2019, 12, 25))
        create(:allocation, budget: budget, name: 'Rent', is_cumulative: false)
        snacks = create(:allocation, budget: budget, name: 'Snacks', is_cumulative: true)
        groceries = create(:allocation, budget: budget, name: 'Groceries', is_cumulative: true)

        expect(budget.weekly_allocations).to eq [groceries, snacks]
      end
    end
  end
end
