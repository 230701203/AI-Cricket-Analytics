export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      ai_conversations: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          id?: string;
          title?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          title?: string;
        };
        Relationships: [];
      };
      ai_messages: {
        Row: {
          content: string;
          conversation_id: string;
          created_at: string;
          id: string;
          role: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          conversation_id: string;
          created_at?: string;
          id?: string;
          role: string;
        };
        Update: {
          content?: string;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            referencedRelation: "ai_conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      auction_players: {
        Row: {
          auction_id: string;
          base_price: number;
          id: string;
          is_bought: boolean;
          player_id: string;
          predicted_value: number | null;
          sold_price: number | null;
          valuation_factors: Json | null;
        };
        ComputedFields: never;
        Insert: {
          auction_id: string;
          base_price?: number;
          id?: string;
          is_bought?: boolean;
          player_id: string;
          predicted_value?: number | null;
          sold_price?: number | null;
          valuation_factors?: Json | null;
        };
        Update: {
          auction_id?: string;
          base_price?: number;
          id?: string;
          is_bought?: boolean;
          player_id?: string;
          predicted_value?: number | null;
          sold_price?: number | null;
          valuation_factors?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "auction_players_auction_id_fkey";
            columns: ["auction_id"];
            referencedRelation: "auctions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "auction_players_player_id_fkey";
            columns: ["player_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      auctions: {
        Row: {
          budget: number;
          created_at: string;
          created_by: string;
          currency: string;
          id: string;
          name: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          budget?: number;
          created_at?: string;
          created_by?: string;
          currency?: string;
          id?: string;
          name: string;
          status?: string;
        };
        Update: {
          budget?: number;
          created_at?: string;
          created_by?: string;
          currency?: string;
          id?: string;
          name?: string;
          status?: string;
        };
        Relationships: [];
      };
      balls: {
        Row: {
          ball_number: number;
          batter_id: string | null;
          bowler_id: string | null;
          byes: number;
          commentary: string | null;
          created_at: string;
          dismissed_player_id: string | null;
          extra_runs: number;
          extra_type: string | null;
          fielder_id: string | null;
          id: string;
          innings_id: string;
          is_wicket: boolean;
          legbyes: number;
          noballs: number;
          non_striker_id: string | null;
          over_number: number;
          penalty: number;
          runs_off_bat: number;
          wicket_type: string | null;
          wides: number;
        };
        ComputedFields: never;
        Insert: {
          ball_number: number;
          batter_id?: string | null;
          bowler_id?: string | null;
          byes?: number;
          commentary?: string | null;
          created_at?: string;
          dismissed_player_id?: string | null;
          extra_runs?: number;
          extra_type?: string | null;
          fielder_id?: string | null;
          id?: string;
          innings_id: string;
          is_wicket?: boolean;
          legbyes?: number;
          noballs?: number;
          non_striker_id?: string | null;
          over_number: number;
          penalty?: number;
          runs_off_bat?: number;
          wicket_type?: string | null;
          wides?: number;
        };
        Update: {
          ball_number?: number;
          batter_id?: string | null;
          bowler_id?: string | null;
          byes?: number;
          commentary?: string | null;
          created_at?: string;
          dismissed_player_id?: string | null;
          extra_runs?: number;
          extra_type?: string | null;
          fielder_id?: string | null;
          id?: string;
          innings_id?: string;
          is_wicket?: boolean;
          legbyes?: number;
          noballs?: number;
          non_striker_id?: string | null;
          over_number?: number;
          penalty?: number;
          runs_off_bat?: number;
          wicket_type?: string | null;
          wides?: number;
        };
        Relationships: [
          {
            foreignKeyName: "balls_batter_id_fkey";
            columns: ["batter_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "balls_bowler_id_fkey";
            columns: ["bowler_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "balls_dismissed_player_id_fkey";
            columns: ["dismissed_player_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "balls_fielder_id_fkey";
            columns: ["fielder_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "balls_innings_id_fkey";
            columns: ["innings_id"];
            referencedRelation: "innings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "balls_non_striker_id_fkey";
            columns: ["non_striker_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      innings: {
        Row: {
          balls: number;
          batting_team_id: string;
          bowling_team_id: string;
          extras: number;
          id: string;
          is_complete: boolean;
          match_id: string;
          number: number;
          runs: number;
          wickets: number;
        };
        ComputedFields: never;
        Insert: {
          balls?: number;
          batting_team_id: string;
          bowling_team_id: string;
          extras?: number;
          id?: string;
          is_complete?: boolean;
          match_id: string;
          number: number;
          runs?: number;
          wickets?: number;
        };
        Update: {
          balls?: number;
          batting_team_id?: string;
          bowling_team_id?: string;
          extras?: number;
          id?: string;
          is_complete?: boolean;
          match_id?: string;
          number?: number;
          runs?: number;
          wickets?: number;
        };
        Relationships: [
          {
            foreignKeyName: "innings_batting_team_id_fkey";
            columns: ["batting_team_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "innings_batting_team_id_fkey";
            columns: ["batting_team_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "innings_bowling_team_id_fkey";
            columns: ["bowling_team_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "innings_bowling_team_id_fkey";
            columns: ["bowling_team_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "innings_match_id_fkey";
            columns: ["match_id"];
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
      match_squads: {
        Row: {
          batting_order: number;
          id: string;
          in_playing_xi: boolean;
          is_captain: boolean;
          is_wicketkeeper: boolean;
          match_id: string;
          player_id: string;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          batting_order?: number;
          id?: string;
          in_playing_xi?: boolean;
          is_captain?: boolean;
          is_wicketkeeper?: boolean;
          match_id: string;
          player_id: string;
          team_id: string;
        };
        Update: {
          batting_order?: number;
          id?: string;
          in_playing_xi?: boolean;
          is_captain?: boolean;
          is_wicketkeeper?: boolean;
          match_id?: string;
          player_id?: string;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "match_squads_match_id_fkey";
            columns: ["match_id"];
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_squads_player_id_fkey";
            columns: ["player_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_squads_team_id_fkey";
            columns: ["team_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "match_squads_team_id_fkey";
            columns: ["team_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      match_summaries: {
        Row: {
          content: string;
          created_at: string;
          created_by: string;
          id: string;
          match_id: string;
          model_version: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          match_id: string;
          model_version: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          match_id?: string;
          model_version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "match_summaries_match_id_fkey";
            columns: ["match_id"];
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
      matches: {
        Row: {
          away_team_id: string;
          created_at: string;
          created_by: string | null;
          external_id: string | null;
          format: Database["public"]["Enums"]["cricket_format"];
          home_team_id: string;
          id: string;
          last_synced_at: string | null;
          overs: number | null;
          result_text: string | null;
          scheduled_at: string;
          source: Database["public"]["Enums"]["data_source"];
          status: Database["public"]["Enums"]["match_status"];
          toss_decision: string | null;
          toss_winner_id: string | null;
          tournament_id: string | null;
          venue_id: string | null;
          winner_team_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          away_team_id: string;
          created_at?: string;
          created_by?: string | null;
          external_id?: string | null;
          format?: Database["public"]["Enums"]["cricket_format"];
          home_team_id: string;
          id?: string;
          last_synced_at?: string | null;
          overs?: number | null;
          result_text?: string | null;
          scheduled_at?: string;
          source?: Database["public"]["Enums"]["data_source"];
          status?: Database["public"]["Enums"]["match_status"];
          toss_decision?: string | null;
          toss_winner_id?: string | null;
          tournament_id?: string | null;
          venue_id?: string | null;
          winner_team_id?: string | null;
        };
        Update: {
          away_team_id?: string;
          created_at?: string;
          created_by?: string | null;
          external_id?: string | null;
          format?: Database["public"]["Enums"]["cricket_format"];
          home_team_id?: string;
          id?: string;
          last_synced_at?: string | null;
          overs?: number | null;
          result_text?: string | null;
          scheduled_at?: string;
          source?: Database["public"]["Enums"]["data_source"];
          status?: Database["public"]["Enums"]["match_status"];
          toss_decision?: string | null;
          toss_winner_id?: string | null;
          tournament_id?: string | null;
          venue_id?: string | null;
          winner_team_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "matches_away_team_id_fkey";
            columns: ["away_team_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "matches_away_team_id_fkey";
            columns: ["away_team_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_home_team_id_fkey";
            columns: ["home_team_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "matches_home_team_id_fkey";
            columns: ["home_team_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_toss_winner_id_fkey";
            columns: ["toss_winner_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "matches_toss_winner_id_fkey";
            columns: ["toss_winner_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_tournament_id_fkey";
            columns: ["tournament_id"];
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_venue_id_fkey";
            columns: ["venue_id"];
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_winner_team_id_fkey";
            columns: ["winner_team_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "matches_winner_team_id_fkey";
            columns: ["winner_team_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          created_at: string;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      pitch_reports: {
        Row: {
          ai_verdict: Json | null;
          bounce: number;
          cracks: number;
          created_at: string;
          created_by: string;
          dew_expected: boolean;
          grass_cover: number;
          hardness: number;
          id: string;
          match_id: string | null;
          moisture: number;
          venue_name: string;
          weather: string;
        };
        ComputedFields: never;
        Insert: {
          ai_verdict?: Json | null;
          bounce?: number;
          cracks?: number;
          created_at?: string;
          created_by?: string;
          dew_expected?: boolean;
          grass_cover?: number;
          hardness?: number;
          id?: string;
          match_id?: string | null;
          moisture?: number;
          venue_name?: string;
          weather?: string;
        };
        Update: {
          ai_verdict?: Json | null;
          bounce?: number;
          cracks?: number;
          created_at?: string;
          created_by?: string;
          dew_expected?: boolean;
          grass_cover?: number;
          hardness?: number;
          id?: string;
          match_id?: string | null;
          moisture?: number;
          venue_name?: string;
          weather?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pitch_reports_match_id_fkey";
            columns: ["match_id"];
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
      player_match_stats: {
        Row: {
          balls_bowled: number;
          balls_faced: number;
          batted: boolean;
          catches: number;
          fours: number;
          id: string;
          innings_number: number;
          match_id: string;
          player_id: string;
          runs: number;
          runs_conceded: number;
          sixes: number;
          was_out: boolean;
          wickets: number;
        };
        ComputedFields: never;
        Insert: {
          balls_bowled?: number;
          balls_faced?: number;
          batted?: boolean;
          catches?: number;
          fours?: number;
          id?: string;
          innings_number?: number;
          match_id: string;
          player_id: string;
          runs?: number;
          runs_conceded?: number;
          sixes?: number;
          was_out?: boolean;
          wickets?: number;
        };
        Update: {
          balls_bowled?: number;
          balls_faced?: number;
          batted?: boolean;
          catches?: number;
          fours?: number;
          id?: string;
          innings_number?: number;
          match_id?: string;
          player_id?: string;
          runs?: number;
          runs_conceded?: number;
          sixes?: number;
          was_out?: boolean;
          wickets?: number;
        };
        Relationships: [
          {
            foreignKeyName: "player_match_stats_match_id_fkey";
            columns: ["match_id"];
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_match_stats_player_id_fkey";
            columns: ["player_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      players: {
        Row: {
          batting_style: string | null;
          bowling_style: string | null;
          country: string;
          created_at: string;
          cricapi_id: string | null;
          cricsheet_id: string | null;
          dob: string | null;
          full_name: string;
          id: string;
          is_captain: boolean;
          last_played: string | null;
          role: Database["public"]["Enums"]["player_role"] | null;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          batting_style?: string | null;
          bowling_style?: string | null;
          country: string;
          created_at?: string;
          cricapi_id?: string | null;
          cricsheet_id?: string | null;
          dob?: string | null;
          full_name: string;
          id?: string;
          is_captain?: boolean;
          last_played?: string | null;
          role?: Database["public"]["Enums"]["player_role"] | null;
          team_id: string;
        };
        Update: {
          batting_style?: string | null;
          bowling_style?: string | null;
          country?: string;
          created_at?: string;
          cricapi_id?: string | null;
          cricsheet_id?: string | null;
          dob?: string | null;
          full_name?: string;
          id?: string;
          is_captain?: boolean;
          last_played?: string | null;
          role?: Database["public"]["Enums"]["player_role"] | null;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "players_team_id_fkey";
            columns: ["team_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "players_team_id_fkey";
            columns: ["team_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      predictions: {
        Row: {
          created_at: string;
          created_by: string;
          factors: NonNullable<Json>;
          id: string;
          inputs: NonNullable<Json>;
          kind: string;
          match_id: string | null;
          model_version: string;
          output: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          factors?: NonNullable<Json>;
          id?: string;
          inputs?: NonNullable<Json>;
          kind: string;
          match_id?: string | null;
          model_version?: string;
          output?: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          factors?: NonNullable<Json>;
          id?: string;
          inputs?: NonNullable<Json>;
          kind?: string;
          match_id?: string | null;
          model_version?: string;
          output?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "predictions_match_id_fkey";
            columns: ["match_id"];
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
      game_matches: {
        Row: {
          balls_bowled: number | null;
          balls_faced: number | null;
          catches: number | null;
          created_at: string;
          created_by: string;
          id: string;
          notes: string;
          opponent: string;
          played_on: string;
          result: string;
          runs: number | null;
          runs_conceded: number | null;
          was_out: boolean;
          wickets: number | null;
        };
        ComputedFields: never;
        Insert: {
          balls_bowled?: number | null;
          balls_faced?: number | null;
          catches?: number | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          notes?: string;
          opponent?: string;
          played_on: string;
          result?: string;
          runs?: number | null;
          runs_conceded?: number | null;
          was_out?: boolean;
          wickets?: number | null;
        };
        Update: {
          balls_bowled?: number | null;
          balls_faced?: number | null;
          catches?: number | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          notes?: string;
          opponent?: string;
          played_on?: string;
          result?: string;
          runs?: number | null;
          runs_conceded?: number | null;
          was_out?: boolean;
          wickets?: number | null;
        };
        Relationships: [];
      };
      game_profiles: {
        Row: {
          age: number | null;
          batting_style: string;
          bowling_style: string;
          created_by: string;
          goals: string;
          height_cm: number | null;
          kind: string;
          level: string;
          name: string;
          role: string;
          squad_size: number | null;
          updated_at: string;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          age?: number | null;
          batting_style?: string;
          bowling_style?: string;
          created_by?: string;
          goals?: string;
          height_cm?: number | null;
          kind?: string;
          level?: string;
          name: string;
          role?: string;
          squad_size?: number | null;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Update: {
          age?: number | null;
          batting_style?: string;
          bowling_style?: string;
          created_by?: string;
          goals?: string;
          height_cm?: number | null;
          kind?: string;
          level?: string;
          name?: string;
          role?: string;
          squad_size?: number | null;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Relationships: [];
      };
      game_questions: {
        Row: {
          answer: string;
          created_at: string;
          created_by: string;
          id: string;
          question: string;
        };
        ComputedFields: never;
        Insert: {
          answer: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          question: string;
        };
        Update: {
          answer?: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          question?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          age_group: string;
          batting_style: string;
          bowling_style: string;
          city: string;
          date_of_birth: string | null;
          experience_years: number | null;
          level: string;
          playing_role: string;
          avatar_url: string | null;
          created_at: string;
          full_name: string;
          id: string;
          organization: string;
          organization_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          age_group?: string;
          batting_style?: string;
          bowling_style?: string;
          city?: string;
          date_of_birth?: string | null;
          experience_years?: number | null;
          level?: string;
          playing_role?: string;
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string;
          id: string;
          organization?: string;
          organization_id?: string | null;
        };
        Update: {
          age_group?: string;
          batting_style?: string;
          bowling_style?: string;
          city?: string;
          date_of_birth?: string | null;
          experience_years?: number | null;
          level?: string;
          playing_role?: string;
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string;
          id?: string;
          organization?: string;
          organization_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      sync_logs: {
        Row: {
          detail: string | null;
          finished_at: string | null;
          id: string;
          source: Database["public"]["Enums"]["data_source"];
          started_at: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          detail?: string | null;
          finished_at?: string | null;
          id?: string;
          source: Database["public"]["Enums"]["data_source"];
          started_at?: string;
          status: string;
        };
        Update: {
          detail?: string | null;
          finished_at?: string | null;
          id?: string;
          source?: Database["public"]["Enums"]["data_source"];
          started_at?: string;
          status?: string;
        };
        Relationships: [];
      };
      teams: {
        Row: {
          accent: string;
          country: string;
          created_at: string;
          flag: string;
          id: string;
          is_tracked: boolean;
          name: string;
          short_name: string;
        };
        ComputedFields: never;
        Insert: {
          accent?: string;
          country: string;
          created_at?: string;
          flag?: string;
          id?: string;
          is_tracked?: boolean;
          name: string;
          short_name: string;
        };
        Update: {
          accent?: string;
          country?: string;
          created_at?: string;
          flag?: string;
          id?: string;
          is_tracked?: boolean;
          name?: string;
          short_name?: string;
        };
        Relationships: [];
      };
      tournament_teams: {
        Row: {
          id: string;
          lost: number;
          nrr: number;
          played: number;
          points: number;
          team_id: string;
          tournament_id: string;
          won: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          lost?: number;
          nrr?: number;
          played?: number;
          points?: number;
          team_id: string;
          tournament_id: string;
          won?: number;
        };
        Update: {
          id?: string;
          lost?: number;
          nrr?: number;
          played?: number;
          points?: number;
          team_id?: string;
          tournament_id?: string;
          won?: number;
        };
        Relationships: [
          {
            foreignKeyName: "tournament_teams_team_id_fkey";
            columns: ["team_id"];
            referencedRelation: "team_stats";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "tournament_teams_team_id_fkey";
            columns: ["team_id"];
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tournament_teams_tournament_id_fkey";
            columns: ["tournament_id"];
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
        ];
      };
      tournaments: {
        Row: {
          created_at: string;
          created_by: string | null;
          end_date: string | null;
          format: string;
          id: string;
          name: string;
          start_date: string | null;
          status: Database["public"]["Enums"]["tournament_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          end_date?: string | null;
          format?: string;
          id?: string;
          name: string;
          start_date?: string | null;
          status?: Database["public"]["Enums"]["tournament_status"];
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          end_date?: string | null;
          format?: string;
          id?: string;
          name?: string;
          start_date?: string | null;
          status?: Database["public"]["Enums"]["tournament_status"];
        };
        Relationships: [];
      };
      training_plans: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          plan: NonNullable<Json>;
          player_id: string;
          progress: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          id?: string;
          plan?: NonNullable<Json>;
          player_id: string;
          progress?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          plan?: NonNullable<Json>;
          player_id?: string;
          progress?: number;
        };
        Relationships: [
          {
            foreignKeyName: "training_plans_player_id_fkey";
            columns: ["player_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      venues: {
        Row: {
          avg_first_innings: number | null;
          city: string | null;
          country: string | null;
          id: string;
          name: string;
          notes: string;
          pace_factor: number | null;
          spin_factor: number | null;
        };
        ComputedFields: never;
        Insert: {
          avg_first_innings?: number | null;
          city?: string | null;
          country?: string | null;
          id?: string;
          name: string;
          notes?: string;
          pace_factor?: number | null;
          spin_factor?: number | null;
        };
        Update: {
          avg_first_innings?: number | null;
          city?: string | null;
          country?: string | null;
          id?: string;
          name?: string;
          notes?: string;
          pace_factor?: number | null;
          spin_factor?: number | null;
        };
        Relationships: [];
      };
    };
    Views: {
      player_phase_stats: {
        Row: {
          balls: number | null;
          dismissals: number | null;
          format: Database["public"]["Enums"]["cricket_format"] | null;
          id: string | null;
          phase: string | null;
          player_id: string | null;
          runs: number | null;
          strike_rate: number | null;
          vs_type: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "balls_batter_id_fkey";
            columns: ["player_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      player_form: {
        Row: {
          balls_bowled: number | null;
          balls_faced: number | null;
          format: Database["public"]["Enums"]["cricket_format"] | null;
          innings: number | null;
          last_played: string | null;
          matches: number | null;
          player_id: string | null;
          runs: number | null;
          runs_conceded: number | null;
          wickets: number | null;
        };
        Relationships: [];
      };
      player_leaderboard: {
        Row: {
          full_name: string | null;
          role: Database["public"]["Enums"]["player_role"] | null;
          team_id: string | null;
          team_name: string | null;
          balls_bowled: number | null;
          balls_faced: number | null;
          batting_avg: number | null;
          best_bowling: string | null;
          bowling_avg: number | null;
          catches: number | null;
          economy: number | null;
          fifties: number | null;
          format: Database["public"]["Enums"]["cricket_format"] | null;
          high_score: number | null;
          hundreds: number | null;
          id: string | null;
          innings: number | null;
          matches: number | null;
          player_id: string | null;
          runs: number | null;
          runs_conceded: number | null;
          span: Database["public"]["Enums"]["stat_span"] | null;
          strike_rate: number | null;
          wickets: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "player_match_stats_player_id_fkey";
            columns: ["id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_match_stats_player_id_fkey";
            columns: ["player_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      player_stats: {
        Row: {
          balls_bowled: number | null;
          balls_faced: number | null;
          batting_avg: number | null;
          best_bowling: string | null;
          bowling_avg: number | null;
          catches: number | null;
          economy: number | null;
          fifties: number | null;
          format: Database["public"]["Enums"]["cricket_format"] | null;
          high_score: number | null;
          hundreds: number | null;
          id: string | null;
          innings: number | null;
          matches: number | null;
          player_id: string | null;
          runs: number | null;
          runs_conceded: number | null;
          span: Database["public"]["Enums"]["stat_span"] | null;
          strike_rate: number | null;
          wickets: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "player_match_stats_player_id_fkey";
            columns: ["id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_match_stats_player_id_fkey";
            columns: ["player_id"];
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      team_stats: {
        Row: {
          format: Database["public"]["Enums"]["cricket_format"] | null;
          lost: number | null;
          no_winner: number | null;
          played: number | null;
          team_id: string | null;
          won: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      venue_stats: {
        Row: {
          avg_first_innings: number | null;
          format: Database["public"]["Enums"]["cricket_format"] | null;
          matches: number | null;
          venue_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "matches_venue_id_fkey";
            columns: ["venue_id"];
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      admin_set_role: {
        Args: {
          _email: string;
          _organization?: string;
          _role: Database["public"]["Enums"]["app_role"];
        };
        Returns: undefined;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      manages: { Args: { _owner: string }; Returns: boolean };
      set_my_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] };
        Returns: undefined;
      };
      refresh_player_profiles: { Args: never; Returns: undefined };
    };
    Enums: {
      app_role: "management" | "coach" | "analyst" | "player" | "guest";
      cricket_format: "t20" | "odi" | "test";
      data_source: "manual" | "cricsheet" | "cricapi";
      match_status: "scheduled" | "live" | "completed" | "abandoned";
      player_role: "batter" | "bowler" | "all-rounder" | "wicketkeeper";
      stat_span: "last_3y" | "career";
      tournament_status: "upcoming" | "ongoing" | "completed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["management", "coach", "analyst", "player", "guest"],
      cricket_format: ["t20", "odi", "test"],
      data_source: ["manual", "cricsheet", "cricapi"],
      match_status: ["scheduled", "live", "completed", "abandoned"],
      player_role: ["batter", "bowler", "all-rounder", "wicketkeeper"],
      stat_span: ["last_3y", "career"],
      tournament_status: ["upcoming", "ongoing", "completed"],
    },
  },
} as const;
