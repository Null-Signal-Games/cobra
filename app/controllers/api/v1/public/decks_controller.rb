# frozen_string_literal: true

module Api
  module V1
    module Public
      # Controller for the Deck resource. A tournament ID is required and enforced in the resource.
      class DecksController < PublicApiController
        def index
          params[:filter] ||= {}
          params[:filter][:tournament_id] = params[:tournament_id]
          add_total_stat(params)
          base_scope = decks_base_scope
          decks = DeckResource.all(params, base_scope)
          respond_with(decks)
        end

        def show
          base_scope = decks_base_scope.where(tournament_id: params[:tournament_id])
          deck = DeckResource.find(params, base_scope)
          respond_with(deck)
        end

        private

        def decks_base_scope
          tournaments_scope = Tournament.public_tournaments
          if current_user.present?
            private_owned_scope = Tournament.where(private: true, user_id: current_user.id)
            tournaments_scope = tournaments_scope.or(private_owned_scope)
          end

          tournament = tournaments_scope.find_by(id: params[:tournament_id])
          return Deck.none unless tournament

          visible_decks(tournament)
        end

        # Same rule as PlayerPolicy#decks?: the tournament organizer sees every deck and players always see
        # their own. Anyone else sees the decks of players in a stage that shares decks with them.
        def visible_decks(tournament)
          decks = Deck.where(tournament:)
          return decks if current_user.present? && tournament.user_id == current_user.id

          stages = tournament.stages.select { |stage| stage.decks_visible_to?(current_user) }
          visible = decks.where(player_id: Registration.where(stage: stages).select(:player_id))
          return visible if current_user.blank?

          visible.or(decks.where(player_id: tournament.players.where(user: current_user).select(:id)))
        end
      end
    end
  end
end
