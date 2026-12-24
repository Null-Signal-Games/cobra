# frozen_string_literal: true

# Self-reported scores, currently only sideloaded (no specific API endpoint).
# The TO sees every report; a player sees only their own reports.
class SelfReportResource < ApplicationResource
  self.validate_endpoints = false
  self.autolink = false

  attribute :id, :integer
  attribute :tournament_id, :integer
  attribute :stage_id, :integer
  attribute :round_id, :integer
  attribute :pairing_id, :integer
  # Holds the reporting user's id, despite the column name.
  attribute :report_player_id, :integer
  attribute :score1, :integer
  attribute :score1_corp, :integer
  attribute :score1_runner, :integer
  attribute :score2, :integer
  attribute :score2_corp, :integer
  attribute :score2_runner, :integer
  attribute :intentional_draw, :boolean

  def base_scope
    return SelfReport.none unless viewer

    organized = Tournament.where(user_id: viewer.id).select(:id)
    SelfReport.where(report_player_id: viewer.id).or(SelfReport.where(tournament_id: organized))
  end
end
