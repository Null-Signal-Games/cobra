# frozen_string_literal: true

# Keeps score1/score2 and the corp/runner side scores consistent. Including models must respond to #side.
module ScoreNormalisation
  extend ActiveSupport::Concern

  included do
    # Normalise before validating so validations see the combined score1/score2.
    before_validation :normalise_scores_before_save
  end

  private

  def normalise_scores_before_save
    combine_separate_side_scores
    ensure_custom_scores_complete
  end

  def combine_separate_side_scores
    return unless (score1_corp.present? && score1_corp.positive?) ||
                  (score1_runner.present? && score1_runner.positive?) ||
                  (score2_corp.present? && score2_corp.positive?) ||
                  (score2_runner.present? && score2_runner.positive?)

    self.score1 = (score1_corp || 0) + (score1_runner || 0)
    self.score2 = (score2_corp || 0) + (score2_runner || 0)
  end

  def ensure_custom_scores_complete
    return unless score1.present? || score2.present?

    self.score1 = score1 || 0
    self.score2 = score2 || 0

    # If a side is set, ensure that the scores for the sides are set properly.
    if side == 'player1_is_corp'
      self.score1_corp = score1
      self.score1_runner = 0
      self.score2_corp = 0
      self.score2_runner = score2
    elsif side == 'player1_is_runner'
      self.score1_corp = 0
      self.score1_runner = score1
      self.score2_corp = score2
      self.score2_runner = 0
    end
  end
end
