
shared_examples_for "CumulativeAllocation" do

  describe "#CumulativeAllocation" do
    before do
      @budget = create(:budget, start_date: Date.new(2019, 12, 25))
      @allocation = create(:allocation, budget: @budget, is_cumulative: true, amount: 6200)
    end

    it "has a flag that determines if allocation is cumulative or not" do
      expect(Allocation.new.is_cumulative).to eq false
      expect(Allocation.new(is_cumulative: true).is_cumulative).to eq true
    end

    describe "#spent_by_week" do
      def add_transaction(date, withdrawal: 0, deposit: 0)
        create(:transaction, allocation: @allocation, transaction_date: date,
                             withdrawal_amount: withdrawal, deposit_amount: deposit)
      end

      before do
        add_transaction(Date.new(2019, 12, 25), withdrawal: 100)
        add_transaction(Date.new(2019, 12, 26), withdrawal: 150)
        add_transaction(Date.new(2019, 12, 27), withdrawal: 200)
        add_transaction(Date.new(2019, 12, 28), withdrawal: 300)
        add_transaction(Date.new(2019, 12, 29), withdrawal: 400)
        add_transaction(Date.new(2020, 1, 24), withdrawal: 50)
      end

      it "sums withdrawals into the budget week each transaction falls in" do
        expect(@allocation.spent_by_week).to eq [450, 700, 0, 0, 50]
      end

      it "nets deposits against withdrawals" do
        add_transaction(Date.new(2019, 12, 30), deposit: 250)
        expect(@allocation.spent_by_week).to eq [450, 450, 0, 0, 50]
      end

      it "ignores transactions dated outside the budget period" do
        add_transaction(Date.new(2019, 12, 24), withdrawal: 999)
        add_transaction(Date.new(2020, 1, 25), withdrawal: 999)
        expect(@allocation.spent_by_week).to eq [450, 700, 0, 0, 50]
      end

      it "accepts an explicit list of weeks" do
        weeks = [{ start_date: Date.new(2019, 12, 25), end_date: Date.new(2019, 12, 31) }]
        expect(@allocation.spent_by_week(weeks)).to eq [1150]
      end
    end
  end
end
