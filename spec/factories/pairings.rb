# frozen_string_literal: true

FactoryBot.define do
  factory :pairing do
    # work around a lack of a direct association for stage from pairing (it is currently going through the round to get it).
    transient do
      stage { nil }
    end

    round { stage ? association(:round, stage:, tournament: stage.tournament) : association(:round) }
    stage_id { round.stage_id }
    tournament_id { round.tournament_id }
    player1 factory: %i[player]
    player2 factory: %i[player]
    score1 { nil }
    score2 { nil }
    side { nil }

    # Scores are nil until reported. Use this when a spec needs the pairing to count as reported
    # (e.g. Pairing.reported) without caring about the result.
    trait :reported do
      score1 { 0 }
      score2 { 0 }
    end

    trait :player1_corp do
      side { :player1_is_corp }
    end

    trait :player1_runner do
      side { :player1_is_runner }
    end
  end
end
