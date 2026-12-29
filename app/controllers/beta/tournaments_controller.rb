# frozen_string_literal: true

module Beta
  class TournamentsController < ApplicationController # rubocop:disable Metrics/ClassLength,Style/Documentation
    include DangerZoneConfirmable

    before_action :set_tournament, only: %i[
      update destroy open_registration close_registration lock_player_registrations
      unlock_player_registrations cut
    ]
    before_action :validate_confirmation_name, only: :destroy

    def update
      authorize @tournament

      params = tournament_params

      error = nil
      errors = {}

      if params[:swiss_format] != @tournament.swiss_format
        first_stage = @tournament.stages.first
        if !first_stage.nil? &&
           ((params[:swiss_format] == 'single_sided' && first_stage.swiss?) ||
           (params[:swiss_format] == 'double_sided' && first_stage.single_sided_swiss?))
          if @tournament.rounds.empty?
            case params[:swiss_format] # rubocop:disable Metrics/BlockNesting
            when 'single_sided'
              first_stage.single_sided_swiss!
            when 'double_sided'
              first_stage.swiss!
            end
            first_stage.save
          else
            error = "Can't change Swiss format when rounds exist."
          end
        end
      end

      unless error
        if params[:swiss_deck_visibility]
          unless params[:cut_deck_visibility]
            params[:cut_deck_visibility] = Tournament.max_visibility_cut_or_swiss(
              @tournament.cut_deck_visibility, params[:swiss_deck_visibility]
            )
          end
        elsif params[:cut_deck_visibility]
          params[:swiss_deck_visibility] = Tournament.min_visibility_swiss_or_cut(
            @tournament.swiss_deck_visibility, params[:cut_deck_visibility]
          )
        end
        errors = @tournament.errors unless @tournament.update(params)
      end

      respond_to do |format|
        format.json do
          errors['base'] = error if error
          if errors.empty?
            head :ok
          else
            render json: { errors: errors.values }, status: :unprocessable_content
          end
        end
      end
    end

    def destroy
      Tournament.includes(stages: %i[rounds registrations standing_rows table_ranges],
                          players: %i[decks registrations standing_rows]).find(@tournament.id).destroy!

      head :ok
    end

    def open_registration
      authorize @tournament, :edit?

      @tournament.open_registration!

      head :ok
    end

    def close_registration
      authorize @tournament, :edit?

      @tournament.close_registration!

      head :ok
    end

    def lock_player_registrations
      authorize @tournament, :edit?

      @tournament.lock_player_registrations!

      head :ok
    end

    def unlock_player_registrations
      authorize @tournament, :edit?

      @tournament.unlock_player_registrations!

      head :ok
    end

    def cut
      authorize @tournament

      number = params[:number].to_i
      format = params[:elimination_type] == 'single' ? :single_elim : :double_elim
      unless Bracket::Factory.valid_bracket?(number, single_elim: format == :single_elim)
        return render json: { error: "A #{format.to_s.humanize.downcase} cut can't have #{number} players." },
                      status: :unprocessable_content
      end

      @tournament.cut_to!(format, number)

      head :ok
    end

    private

    def set_tournament
      @tournament = Tournament.find(params[:id])
    end

    def tournament_params
      params.require(:tournament).permit(
        :id, :name, :date, :private, :stream_url, :manual_seed, :self_registration, :allow_streaming_opt_out,
        :nrdb_deck_registration, :cut_deck_visibility, :swiss_deck_visibility, :swiss_format, :time_zone,
        :registration_starts, :tournament_starts, :tournament_type_id, :card_set_id, :format_id,
        :deckbuilding_restriction_id, :decklist_required, :organizer_contact, :event_link, :description,
        :official_prize_kit_id, :additional_prizes_description, :allow_self_reporting,
        # Used for demo tournaments
        :num_players, :num_first_round_byes
      )
    end
  end
end
