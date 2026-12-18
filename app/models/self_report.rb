# frozen_string_literal: true

class SelfReport < ApplicationRecord # rubocop:disable Style/Documentation
  include NoEliminationTies
  include ScoreNormalisation

  belongs_to :tournament
  belongs_to :stage
  belongs_to :round
  belongs_to :pairing, touch: true
  delegate :stage, :side, to: :pairing, allow_nil: true
end
