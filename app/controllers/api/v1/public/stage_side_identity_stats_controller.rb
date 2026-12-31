# frozen_string_literal: true

module Api
  module V1
    module Public
      # Controller for the StageSideIdentityStat resource. A tournament ID is required and enforced in the resource.
      class StageSideIdentityStatsController < PublicApiController
        def index
          params[:filter] ||= {}
          params[:filter][:tournament_id] = params[:tournament_id]
          add_total_stat(params)
          base_scope = stats_base_scope
          stats = StageSideIdentityStatResource.all(params, base_scope)
          respond_with(stats)
        end

        def show
          base_scope = stats_base_scope.where(tournament_id: params[:tournament_id])
          stat = StageSideIdentityStatResource.find(params, base_scope)
          respond_with(stat)
        end

        private

        def stats_base_scope
          tournaments_scope = Tournament.public_tournaments
          if current_user.present?
            private_owned_scope = Tournament.where(private: true, user_id: current_user.id)
            tournaments_scope = tournaments_scope.or(private_owned_scope)
          end

          # Empty until the first round is paired, even for the tournament organizer, to keep identities hidden.
          tournament = tournaments_scope.find_by(id: params[:tournament_id])
          return StageSideIdentityStat.none unless tournament&.show_identities?

          StageSideIdentityStat.where(tournament: tournaments_scope)
        end
      end
    end
  end
end
