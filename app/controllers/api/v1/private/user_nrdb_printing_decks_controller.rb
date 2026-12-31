# frozen_string_literal: true

module Api
  module V1
    module Private
      # Controller for the decks in the signed-in user's NetrunnerDB account, most recently updated first.
      class UserNrdbPrintingDecksController < PrivateApiController
        rescue_from Nrdb::Connection::Error, Faraday::Error, JSON::ParserError, with: :render_nrdb_unavailable
        rescue_from Graphiti::Errors::RecordNotFound, with: :render_not_found

        def index
          decks = nrdb.decks.map { |deck| NrdbPrintingDeck.from_nrdb(deck) }
          respond_with(::Private::NrdbPrintingDeckResource.all(params, decks))
        end

        def show
          decks = [nrdb.deck(params[:id])].compact.map { |deck| NrdbPrintingDeck.from_nrdb(deck) }
          respond_with(::Private::NrdbPrintingDeckResource.find(params, decks))
        end

        private

        def nrdb
          Nrdb::Connection.new(current_user)
        end

        def render_nrdb_unavailable
          render_error('502', 'Bad Gateway', 'Could not load decks from NetrunnerDB.')
        end

        def render_not_found
          render_error('404', 'Graphiti::Errors::RecordNotFound', 'Specified Record Not Found')
        end

        def render_error(status, title, detail)
          render json: { errors: [{ status:, title:, detail: }] }, status: status.to_i
        end
      end
    end
  end
end
