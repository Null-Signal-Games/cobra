# frozen_string_literal: true

# Public resource for StageSideIdentityStat objects.
class StageSideIdentityStatResource < ApplicationResource
  primary_endpoint '/tournaments/:tournament_id/stage_side_identity_stats', %i[index show]
  # Allow this resource to be used from multiple paths, not just the expected default.
  self.validate_endpoints = false

  # Since this is scoped to tournaments, set a larger page size by default.
  self.default_page_size = 1000

  # Construct the self link manually since we have non-standard scoping and
  # the default impl from Graphiti is incorrect in this case.
  link :self do |model|
    "/api/v1/public/tournaments/#{model.tournament_id}/stage_side_identity_stats/#{model.id}"
  end

  attribute :id, :string
  attribute :tournament_id, :integer
  attribute :stage_id, :integer
  attribute :stage_number, :integer
  # Stored as an integer, so string filters don't work. Filter by stage_id instead.
  attribute :stage_format, :string, filterable: false
  attribute :side, :string
  attribute :identity_id, :integer
  attribute :identity, :string
  attribute :faction, :string
  attribute :num_players, :integer

  belongs_to :tournament

  belongs_to :stage do
    params do |hash, stats|
      hash[:filter][:tournament_id] = stats.map(&:tournament_id).uniq.join(',')
    end
    link do |stat|
      "/api/v1/public/tournaments/#{stat.tournament_id}/stages/#{stat.stage_id}"
    end
  end

  filter :tournament_id, :integer, required: true
end
