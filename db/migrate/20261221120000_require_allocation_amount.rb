class RequireAllocationAmount < ActiveRecord::Migration[8.1]
  def up
    execute 'UPDATE allocations SET amount = 0 WHERE amount IS NULL'
    change_column_default :allocations, :amount, 0
    change_column_null :allocations, :amount, false
  end

  def down
    change_column_null :allocations, :amount, true
    change_column_default :allocations, :amount, nil
  end
end
