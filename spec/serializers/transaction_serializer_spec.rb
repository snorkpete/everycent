# == Schema Information
#
# Table name: transactions
#
#  id                      :integer          not null, primary key
#  bank_ref                :string
#  brought_forward_status  :string
#  camt_imported           :boolean          default(FALSE)
#  deposit_amount          :integer          default(0)
#  description             :string
#  is_manual_adjustment    :boolean          default(FALSE)
#  payee_code              :string
#  payee_name              :string
#  status                  :string
#  transaction_date        :date
#  withdrawal_amount       :integer          default(0)
#  created_at              :datetime         not null
#  updated_at              :datetime         not null
#  allocation_id           :integer
#  bank_account_id         :integer
#  budget_id               :integer
#  household_id            :bigint
#  payee_id                :integer
#  sink_fund_allocation_id :integer
#  transfer_account_id     :bigint
#
# Indexes
#
#  index_transactions_on_allocation_id                 (allocation_id)
#  index_transactions_on_bank_account_id               (bank_account_id)
#  index_transactions_on_bank_account_id_and_bank_ref  (bank_account_id,bank_ref) UNIQUE
#  index_transactions_on_budget_id                     (budget_id)
#  index_transactions_on_household_id                  (household_id)
#  index_transactions_on_transaction_date              (transaction_date)
#  index_transactions_on_transfer_account_id           (transfer_account_id)
#
# Foreign Keys
#
#  fk_rails_...  (household_id => households.id) ON UPDATE => cascade
#  fk_rails_...  (transfer_account_id => bank_accounts.id) ON DELETE => nullify
#
require 'rails_helper'

RSpec.describe TransactionSerializer do
  before do
    @household = create(:household)
    ActsAsTenant.current_tenant = @household
  end

  it 'includes the transfer account, so saving the transaction again keeps it' do
    other_account = create(:bank_account)
    transaction = create(:transaction, transfer_account: other_account)

    json = described_class.new(transaction).as_json

    expect(json[:transfer_account_id]).to eq(other_account.id)
  end
end
