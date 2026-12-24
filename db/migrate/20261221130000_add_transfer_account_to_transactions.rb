class AddTransferAccountToTransactions < ActiveRecord::Migration[8.1]
  def change
    # The other household account in a transfer between two of our own accounts.
    # Nullify on delete: removing an account shouldn't take the other side's history with it.
    add_reference :transactions, :transfer_account,
                  foreign_key: { to_table: :bank_accounts, on_delete: :nullify }
  end
end
