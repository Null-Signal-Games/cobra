# frozen_string_literal: true

class Pairing < ApplicationRecord # rubocop:disable Style/Documentation
  belongs_to :tournament
  belongs_to :stage
  belongs_to :round, touch: true
  # Will return NilPlayer for byes.
  belongs_to :player1, class_name: 'Player', optional: true
  belongs_to :player2, class_name: 'Player', optional: true
  # Will return simple nil for byes. Added for Graphiti sideloads.
  belongs_to :player1_record, class_name: 'Player', foreign_key: :player1_id, optional: true, inverse_of: false
  belongs_to :player2_record, class_name: 'Player', foreign_key: :player2_id, optional: true, inverse_of: false

  has_many :self_reports, dependent: :destroy

  scope :non_bye, -> { where('player1_id IS NOT NULL AND player2_id IS NOT NULL') }
  scope :bye, -> { where('player1_id IS NULL OR player2_id IS NULL') }
  scope :reported, -> { where('score1 IS NOT NULL AND score2 IS NOT NULL') }
  scope :completed, -> { joins(:round).where(rounds: { completed: true }) }
  scope :for_stage, ->(stage) { where(stage:) }
  scope :for_player, ->(player) { where(player1: player).or(where(player2: player)) }
  scope :for_players, lambda { |player1, player2|
                        where(player1:, player2:).or(where(player1: player2, player2: player1))
                      }

  include NoEliminationTies
  include ScoreNormalisation

  validate :players_are_different, if: -> { will_save_change_to_player1_id? || will_save_change_to_player2_id? }

  after_update :cache_standings!, if: proc { round.completed? }
  delegate :cache_standings!, to: :stage

  enum :side, { player1_is_corp: 1, player1_is_runner: 2 }

  def players
    [player1, player2]
  end

  def player1
    super || NilPlayer.new
  end

  def player2
    super || NilPlayer.new
  end

  def reported?
    score1.present? || score2.present?
  end

  def score_for(player)
    return unless players.include? player

    player1 == player ? score1 : score2
  end

  def opponent_for(player)
    return unless players.include? player

    player1 == player ? player2 : player1
  end

  def winner
    return if score1 == score2

    score1 > score2 ? player1 : player2
  end

  def loser
    return if score1 == score2

    score1 < score2 ? player1 : player2
  end

  def player1_side
    return unless side

    player1_is_corp? ? :corp : :runner
  end

  def player2_side
    return unless side

    player1_is_corp? ? :runner : :corp
  end

  def decks_visible_to?(user)
    return false if !stage.single_sided? || side.nil?

    stage.decks_visible_to?(user)
  end

  def player1_deck
    if side.nil?
      nil
    else
      player1_is_corp? ? player1.corp_deck : player1.runner_deck
    end
  end

  def player2_deck
    if side.nil?
      nil
    else
      player1_is_runner? ? player2.corp_deck : player2.runner_deck
    end
  end

  def side_for(player)
    return unless players.include? player

    player1 == player ? player1_side : player2_side
  end

  def table_label
    stage.elimination? ? "Game #{table_number}" : "Table #{table_number}"
  end

  def fixed_table_number?
    players.any?(&:fixed_table_number?)
  end

  def fixed_table_number
    players.filter(&:fixed_table_number?).map(&:fixed_table_number).min
  end

  def bye?
    !(player1_id? && player2_id?)
  end

  private

  def players_are_different
    return unless player1_id.present? && player1_id == player2_id

    errors.add(:base, 'A player cannot be paired against themselves')
  end
end
