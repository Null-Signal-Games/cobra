# frozen_string_literal: true

FactoryBot.define do
  factory :registration do
    player
    stage
    tournament_id { stage.tournament_id }
    seed { nil }
  end
end
