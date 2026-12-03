[1mdiff --git a/app/controllers/beta/rounds_controller.rb b/app/controllers/beta/rounds_controller.rb[m
[1mindex 13c384b0..567da791 100644[m
[1m--- a/app/controllers/beta/rounds_controller.rb[m
[1m+++ b/app/controllers/beta/rounds_controller.rb[m
[36m@@ -191,10 +191,11 @@[m [mmodule Beta[m
           player1: helpers.player_hash_json(players[player1_id], player1_side(side)),[m
           player2: helpers.player_hash_json(players[player2_id], player2_side(side)),[m
           score1:,[m
[32m+[m[32m          score1_corp:,[m
[32m+[m[32m          score1_runner:,[m
           score2:,[m
[31m-          score_label: score_label(@tournament.swiss_format, player1_side(side),[m
[31m-                                   score1, score1_corp, score1_runner,[m
[31m-                                   score2, score2_corp, score2_runner),[m
[32m+[m[32m          score2_corp:,[m
[32m+[m[32m          score2_runner:,[m
           intentional_draw:,[m
           two_for_one:,[m
           self_reports:,[m
[36m@@ -259,37 +260,5 @@[m [mmodule Beta[m
         (pairing_side == 'player1_is_corp' ? 'runner' : 'corp')[m
       end[m
     end[m
[31m-[m
[31m-    def score_label(swiss_format, player1_side, score1, score1_corp, score1_runner, score2, score2_corp, score2_runner) # rubocop:disable Metrics/ParameterLists[m
[31m-      # No scores reported.[m
[31m-      return '-' if score1.nil? && score2.nil?[m
[31m-[m
[31m-      ws = winning_side(score1_corp, score1_runner, score2_corp, score2_runner)[m
[31m-[m
[31m-      # No winning side means double-sided swiss.[m
[31m-      return "#{score1} - #{score2}" unless ws[m
[31m-[m
[31m-      if swiss_format == 'single_sided'[m
[31m-        # Player 1 is on the right when corp.[m
[31m-        return "#{score1} - #{score2} (#{ws})" if player1_side == 'corp'[m
[31m-[m
[31m-        return "#{score2} - #{score1} (#{ws})"[m
[31m-      end[m
[31m-[m
[31m-      "#{score1} - #{score2} (#{ws})"[m
[31m-    end[m
[31m-[m
[31m-    def winning_side(score1_corp, score1_runner, score2_corp, score2_runner)[m
[31m-      corp_score = (score1_corp || 0) + (score2_corp || 0)[m
[31m-      runner_score = (score1_runner || 0) + (score2_runner || 0)[m
[31m-[m
[31m-      if (corp_score - runner_score).zero?[m
[31m-        nil[m
[31m-      elsif (corp_score - runner_score).negative?[m
[31m-        'R'[m
[31m-      else[m
[31m-        'C'[m
[31m-      end[m
[31m-    end[m
   end[m
 end[m
[1mdiff --git a/app/controllers/rounds_controller.rb b/app/controllers/rounds_controller.rb[m
[1mindex e4153063..9cfaaa9c 100644[m
[1m--- a/app/controllers/rounds_controller.rb[m
[1m+++ b/app/controllers/rounds_controller.rb[m
[36m@@ -149,34 +149,6 @@[m [mclass RoundsController < ApplicationController # rubocop:disable Metrics/ClassLe[m
         self_reports = self_reports.select { |r| r['report_player_id'] == current_user.id }[m
       end[m
 [m
[31m-      # TODO: Move label logic and score_label() to FE[m
[31m-      if self_reports&.any?[m
[31m-        if stage.single_sided? && side == 'player1_is_corp'[m
[31m-          self_reports.each do |r|[m
[31m-            r[:label] = score_label(@tournament.swiss_format,[m
[31m-                                    player1_side(side),[m
[31m-                                    r['score1'],[m
[31m-                                    r['score1_corp'],[m
[31m-                                    r['score1_runner'],[m
[31m-                                    r['score2'],[m
[31m-                                    r['score2_corp'],[m
[31m-                                    r['score2_runner'])[m
[31m-          end[m
[31m-        else[m
[31m-          # Player 2 is the corp (left side) player[m
[31m-          self_reports.each do |r|[m
[31m-            r[:label] = score_label(@tournament.swiss_format,[m
[31m-                                    player2_side(side),[m
[31m-                                    r['score2'],[m
[31m-                                    r['score2_corp'],[m
[31m-                                    r['score2_runner'],[m
[31m-                                    r['score1'],[m
[31m-                                    r['score1_corp'],[m
[31m-                                    r['score1_runner'])[m
[31m-          end[m
[31m-        end[m
[31m-      end[m
[31m-[m
       pairings << {[m
         id:,[m
         table_number:,[m
[36m@@ -199,10 +171,11 @@[m [mclass RoundsController < ApplicationController # rubocop:disable Metrics/ClassLe[m
         player1: pairings_data_player(players[player1_id], player1_side(side)),[m
         player2: pairings_data_player(players[player2_id], player2_side(side)),[m
         score1:,[m
[32m+[m[32m        score1_corp:,[m
[32m+[m[32m        score1_runner:,[m
         score2:,[m
[31m-        score_label: score_label(@tournament.swiss_format, player1_side(side),[m
[31m-                                 score1, score1_corp, score1_runner,[m
[31m-                                 score2, score2_corp, score2_runner),[m
[32m+[m[32m        score2_corp:,[m
[32m+[m[32m        score2_runner:,[m
         intentional_draw:,[m
         two_for_one:,[m
         self_reports:,[m
[36m@@ -239,39 +212,6 @@[m [mclass RoundsController < ApplicationController # rubocop:disable Metrics/ClassLe[m
     }[m
   end[m
 [m
[31m-  def score_label(swiss_format, player1_side, score1, score1_corp, score1_runner, score2, score2_corp, score2_runner) # rubocop:disable Metrics/ParameterLists[m
[31m-    # No scores reported.[m
[31m-    return '-' if score1.nil? && score2.nil?[m
[31m-[m
[31m-    ws = winning_side(score1_corp, score1_runner, score2_corp, score2_runner)[m
[31m-[m
[31m-    # No winning side means double-sided swiss.[m
[31m-    return "#{score1} - #{score2}" unless ws[m
[31m-[m
[31m-    if swiss_format == 'single_sided'[m
[31m-      # Player 1 is on the right when corp.[m
[31m-      return "#{score1} - #{score2} (#{ws})" if player1_side == 'corp'[m
[31m-[m
[31m-      return "#{score2} - #{score1} (#{ws})"[m
[31m-[m
[31m-    end[m
[31m-[m
[31m-    "#{score1} - #{score2} (#{ws})"[m
[31m-  end[m
[31m-[m
[31m-  def winning_side(score1_corp, score1_runner, score2_corp, score2_runner)[m
[31m-    corp_score = (score1_corp || 0) + (score2_corp || 0)[m
[31m-    runner_score = (score1_runner || 0) + (score2_runner || 0)[m
[31m-[m
[31m-    if (corp_score - runner_score).zero?[m
[31m-      nil[m
[31m-    elsif (corp_score - runner_score).negative?[m
[31m-      'R'[m
[31m-    else[m
[31m-      'C'[m
[31m-    end[m
[31m-  end[m
[31m-[m
   def name_with_pronouns(player)[m
     if player.nil?[m
       '(Bye)'[m
