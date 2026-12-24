class MakeInstitutionAndAllocationCategoryNamesNotNull < ActiveRecord::Migration[8.1]
  # Both models already validate name presence; this makes the database agree, so the
  # frontend types can treat name as always present. Any legacy NULL rows get a
  # placeholder name that can be renamed in the app.
  def change
    change_column_null :institutions, :name, false, 'Unnamed institution'
    change_column_null :allocation_categories, :name, false, 'Unnamed category'
  end
end
