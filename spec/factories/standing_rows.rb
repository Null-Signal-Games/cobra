# frozen_string_literal: true

FactoryBot.define do
  factory :standing_row do
    stage
    player
    tournament_id { stage.tournament_id }
    points { 0 }
    sos { 0 }
    extended_sos { 0 }
  end
end
