# frozen_string_literal: true

# Public resource for Pairing objects.
class PairingResource < ApplicationResource
  primary_endpoint '/tournaments/:tournament_id/pairings', %i[index show]
  # Allow this resource to be used from multiple paths, not just the expected default.
  self.validate_endpoints = false

  # Since this is scoped to tournaments, set a larger page size by default.
  self.default_page_size = 1000
  # TODO(plural): Lower this once the pairings pages load pairings by round.
  self.max_page_size = 5000

  # Construct the self link manually since we have non-standard scoping and
  # the default impl from Graphiti is incorrect in this case.
  link :self do |model|
    "/api/v1/public/tournaments/#{model.tournament_id}/pairings/#{model.id}"
  end

  attribute :id, :integer
  attribute :tournament_id, :integer
  attribute :stage_id, :integer
  attribute :round_id, :integer
  attribute :table_number, :integer
  attribute :side, :string
  attribute :score1, :integer
  attribute :score2, :integer
  attribute :score1_corp, :integer
  attribute :score1_runner, :integer
  attribute :score2_corp, :integer
  attribute :score2_runner, :integer
  attribute :table_label, :string, filterable: false, sortable: false do
    @object.table_label
  end
  attribute :player1_id, :integer
  attribute :player2_id, :integer
  attribute :reported, :boolean do
    @object.reported?
  end
  attribute :intentional_draw, :boolean
  attribute :two_for_one, :boolean

  # Whether the viewer is one of the two players.
  attribute :viewer_in_pairing, :boolean, filterable: false, sortable: false do
    viewer_in_pairing?(@object)
  end
  # Same rule as SelfReporting.self_report_allowed, plus the pairing is unreported and the tournament allows it.
  attribute :can_self_report, :boolean, filterable: false, sortable: false do
    viewer_in_pairing?(@object) && !@object.reported? && @object.tournament.allow_self_reporting &&
      viewer_reported_pairing_ids.exclude?(@object.id)
  end

  has_many :self_reports, resource: SelfReportResource, link: false

  belongs_to :round, resource: RoundResource do
    params do |hash, pairings|
      hash[:filter][:tournament_id] = pairings.map(&:tournament_id).uniq.join(',')
    end
    link do |pairing|
      "/api/v1/public/tournaments/#{pairing.tournament_id}/rounds/#{pairing.round_id}"
    end
  end

  belongs_to :player1, resource: PlayerResource, as: :player1_record do
    params do |hash, pairings|
      hash[:filter][:tournament_id] = pairings.map(&:tournament_id).uniq.join(',')
    end
    link do |pairing|
      "/api/v1/public/tournaments/#{pairing.tournament_id}/players/#{pairing.player1_id}" if pairing.player1_id
    end
  end

  belongs_to :player2, resource: PlayerResource, as: :player2_record do
    params do |hash, pairings|
      hash[:filter][:tournament_id] = pairings.map(&:tournament_id).uniq.join(',')
    end
    link do |pairing|
      "/api/v1/public/tournaments/#{pairing.tournament_id}/players/#{pairing.player2_id}" if pairing.player2_id
    end
  end

  def viewer_in_pairing?(pairing)
    viewer.present? && [pairing.player1.user_id, pairing.player2.user_id].include?(viewer.id)
  end

  # One query per request instead of one per pairing.
  def viewer_reported_pairing_ids
    @viewer_reported_pairing_ids ||= SelfReport.where(report_player_id: viewer&.id).pluck(:pairing_id).to_set
  end

  filter :tournament_id, :integer, required: true

  filter :user_id, :integer do
    eq do |scope, value|
      players = Player.where(user_id: value)
      scope.where(player1: players).or(scope.where(player2: players))
    end
  end
end
