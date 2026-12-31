# frozen_string_literal: true

# Read-only model for the number of players using an identity, on one side, in one stage
# mapped to the database view stage_side_identity_stats.
class StageSideIdentityStat < ApplicationRecord
  self.primary_key = :id

  belongs_to :tournament
  belongs_to :stage

  enum :stage_format, Stage.formats

  def readonly?
    true
  end
end
