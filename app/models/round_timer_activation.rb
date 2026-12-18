# frozen_string_literal: true

class RoundTimerActivation < ApplicationRecord # rubocop:disable Style/Documentation
  belongs_to :tournament
  belongs_to :stage
  belongs_to :round, touch: true

  def committed_seconds
    if stop_time.nil?
      0
    else
      stop_time - start_time
    end
  end
end
