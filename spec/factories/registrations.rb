# frozen_string_literal: true

FactoryBot.define do
  factory :registration do
    player
    stage
    tournament { stage.tournament }
    seed { nil }
  end
end
