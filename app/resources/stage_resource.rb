# frozen_string_literal: true

# Public resource for Stage objects.
class StageResource < ApplicationResource
  primary_endpoint '/tournaments/:tournament_id/stages', %i[index show]
  self.validate_endpoints = false

  link :self do |model|
    "/api/v1/public/tournaments/#{model.tournament_id}/stages/#{model.id}"
  end

  self.default_page_size = 50

  attribute :id, :integer
  attribute :tournament_id, :integer
  attribute :number, :integer
  attribute :format, :string
  attribute :name, :string, filterable: false, sortable: false do
    @object.format.titleize
  end
  attribute :is_single_sided, :boolean, filterable: false, sortable: false do
    @object.single_sided?
  end
  attribute :is_elimination, :boolean, filterable: false, sortable: false do
    @object.elimination?
  end
  # Depends on the viewer.
  attribute :view_decks, :boolean, filterable: false, sortable: false do
    @object.decks_visible_to?(viewer)
  end

  # Only for the tournament organizer, and only when requested with extra_fields[stages]=table_count_warning.
  extra_attribute :table_count_warning, :string do
    @object.validate_table_count if tournament_organizer?(@object.tournament)
  end

  attribute :created_at, :datetime
  attribute :updated_at, :datetime

  belongs_to :tournament
  has_many :rounds do
    params do |hash, stages|
      hash[:filter][:tournament_id] = stages.map(&:tournament_id).uniq.join(',')
    end
    link do |stage|
      "/api/v1/public/tournaments/#{stage.tournament_id}/rounds?filter[stage_id]=#{stage.id}"
    end
  end

  filter :tournament_id, :integer, required: true
end
