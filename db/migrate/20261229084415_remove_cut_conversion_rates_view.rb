# frozen_string_literal: true

# The code that used this view has been removed.
class RemoveCutConversionRatesView < ActiveRecord::Migration[8.1]
  def change
    drop_view :cut_conversion_rates, revert_to_version: 3
  end
end
