# frozen_string_literal: true

module Beta
  class PairingsController < ApplicationController # rubocop:disable Style/Documentation
    before_action :set_tournament
    attr_reader :tournament

    def create
      authorize @tournament, :update?

      new_pairing = round.pairings.create(
        pairing_params.merge(stage_id: round.stage_id, tournament_id: round.tournament_id)
      )
      if new_pairing.persisted?
        head :ok
      else
        render json: { errors: new_pairing.errors.full_messages }, status: :unprocessable_content
      end
    end

    def destroy
      authorize @tournament, :update?

      pairing.destroy

      head :ok
    end

    def report
      return self_report if params[:self_report]

      authorize @tournament, :update?

      return head :ok if save_report

      render json: { errors: pairing.errors.full_messages }, status: :unprocessable_content
    end

    def reset_self_report
      authorize @tournament, :update?

      SelfReport.where(pairing_id: pairing.id).destroy_all

      head :ok
    end

    private

    def round
      @round ||= Round.find(params[:round_id])
    end

    def pairing
      @pairing ||= Pairing.find(params[:id])
    end

    def pairing_params
      params.require(:pairing).permit(:player1_id, :player2_id, :table_number, :side)
    end

    def score_params(self_report: false)
      params.require(:self_report) if self_report
      params.require(:pairing)
            .permit(:score1_runner, :score1_corp, :score2_runner, :score2_corp,
                    :score1, :score2, :side, :intentional_draw, :two_for_one)
    end

    def save_report
      return false unless pairing.update(score_params)
      return true unless score_params.key?('side') && pairing.reported?

      score1_corp = pairing.score1_corp
      pairing.score1_corp = pairing.score1_runner
      pairing.score1_runner = score1_corp

      score2_corp = pairing.score2_corp
      pairing.score2_corp = pairing.score2_runner
      pairing.score2_runner = score2_corp

      pairing.save
    end

    def self_report
      authorize @tournament, :self_report?
      authorize pairing, :can_self_report?

      self_report_score = score_params(self_report: true)
                          .merge(pairing_id: pairing.id, round_id: pairing.round_id,
                                 stage_id: pairing.stage_id, tournament_id: pairing.tournament_id)
                          .merge(report_player_id: current_user.id)
      self_report = SelfReport.new(self_report_score)
      unless self_report.save
        return render json: { errors: self_report.errors.full_messages }, status: :unprocessable_content
      end

      # if both players have reported and the reported scores match, finalize scores for the pairing
      reports = Pairing.find(params[:id]).self_reports

      if reports.size == 2
        # if reports don't match, do nothing (later replaced by notification)
        if reports[0].score1 != reports[1].score1 ||
           reports[0].score2 != reports[1].score2 ||
           reports[0].score1_corp != reports[1].score1_corp ||
           reports[0].score2_corp != reports[1].score2_corp ||
           reports[0].score1_runner != reports[1].score1_runner ||
           reports[0].score2_runner != reports[1].score2_runner

          return head :ok
        end

        save_report
      end

      head :ok
    end
  end
end
