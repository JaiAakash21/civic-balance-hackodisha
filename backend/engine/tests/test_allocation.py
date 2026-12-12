import json
import unittest
from itertools import permutations

from backend.engine import simulate


def proposal(project_id, cost, requests, ratings=(1, 1, 1)):
    severity, households, investment_gap = ratings
    return {
        "id": project_id,
        "cost_rupees": cost,
        "request_count": requests,
        "ratings": {
            "severity": severity,
            "households_affected": households,
            "prior_investment_gap": investment_gap,
        },
        "evidence_notes": "Synthetic evidence for the allocation engine tests.",
    }


def demo_projects():
    return [
        proposal("park", 700_000, 80, (1, 4, 1)),
        proposal("drain", 700_000, 12, (5, 4, 5)),
        proposal("lighting", 300_000, 25, (2, 3, 3)),
    ]


class SimulationTests(unittest.TestCase):
    def assert_plan(self, plan, ids, spent, remaining, score):
        self.assertEqual(plan["selected_ids"], ids)
        self.assertEqual(plan["spent_rupees"], spent)
        self.assertEqual(plan["remaining_rupees"], remaining)
        self.assertEqual(plan["score"], score)

    def test_demo_budgets(self):
        cases = [
            (0, [], 0, [], 0),
            (700_000, ["park"], 80, ["drain"], 94),
            (1_000_000, ["lighting", "park"], 105, ["drain", "lighting"], 144),
        ]
        for budget, request_ids, request_score, need_ids, need_score in cases:
            with self.subTest(budget=budget):
                result = simulate(demo_projects(), budget)
                self.assert_plan(
                    result["requests_plan"], request_ids, budget, 0, request_score
                )
                self.assert_plan(result["need_plan"], need_ids, budget, 0, need_score)
                self.assertEqual(result["needs_review"], [])

    def test_demo_policy_counterfactuals(self):
        result = simulate(demo_projects(), 1_000_000)
        self.assertEqual(
            result["need_plan"]["exclusions"],
            [{
                "project_id": "park",
                "cost_rupees": 700_000,
                "reason": "lower_score",
                "alternative": {
                    "selected_ids": ["lighting", "park"],
                    "spent_rupees": 1_000_000,
                    "remaining_rupees": 0,
                    "score": 88,
                },
                "score_loss": 56,
            }],
        )
        drain, = result["requests_plan"]["exclusions"]
        self.assertEqual(drain["project_id"], "drain")
        self.assertEqual(drain["reason"], "lower_score")
        self.assertEqual(drain["score_loss"], 68)
        self.assert_plan(drain["alternative"], ["drain", "lighting"], 1_000_000, 0, 37)
        self.assertEqual(json.loads(json.dumps(result)), result)

    def test_counterfactual_reoptimizes_entire_subset(self):
        projects = [
            proposal("a", 6, 10, (5, 5, 5)),
            proposal("b", 6, 10, (5, 5, 5)),
            proposal("c", 10, 5, (2, 2, 2)),
            proposal("d", 2, 4, (1, 1, 1)),
        ]
        result = simulate(projects, 12)
        for policy, winner_score, alternative_score in (
            ("requests_plan", 20, 9),
            ("need_plan", 200, 60),
        ):
            with self.subTest(policy=policy):
                plan = result[policy]
                self.assert_plan(plan, ["a", "b"], 12, 0, winner_score)
                excluded_c = plan["exclusions"][0]
                self.assertEqual(excluded_c["project_id"], "c")
                self.assert_plan(
                    excluded_c["alternative"], ["c", "d"], 12, 0, alternative_score
                )
                self.assertEqual(
                    excluded_c["score_loss"], winner_score - alternative_score
                )

    def test_budget_limits_winners_and_alternatives(self):
        result = simulate(demo_projects(), 699_999)
        for policy, score in (("requests_plan", 25), ("need_plan", 50)):
            with self.subTest(policy=policy):
                self.assert_plan(result[policy], ["lighting"], 300_000, 399_999, score)
                exclusions = result[policy]["exclusions"]
                self.assertEqual(
                    [entry["project_id"] for entry in exclusions], ["drain", "park"]
                )
                for entry in exclusions:
                    self.assertEqual(entry["cost_rupees"], 700_000)
                    self.assertEqual(entry["reason"], "over_budget")
                    self.assertNotIn("alternative", entry)
        result = simulate(demo_projects(), 700_000)
        for policy in ("requests_plan", "need_plan"):
            for entry in result[policy]["exclusions"]:
                alternative = entry["alternative"]
                self.assertLessEqual(alternative["spent_rupees"], 700_000)
                self.assertEqual(
                    alternative["spent_rupees"] + alternative["remaining_rupees"],
                    700_000,
                )

    def test_ties_use_spend_then_sorted_ids_regardless_of_input_order(self):
        projects = [
            proposal("a", 7, 20),
            proposal("b", 5, 20),
            proposal("c", 5, 20),
        ]
        expected = simulate(projects, 7)
        for ordering in permutations(projects):
            self.assertEqual(simulate(ordering, 7), expected)
        for policy in ("requests_plan", "need_plan"):
            plan = expected[policy]
            self.assert_plan(plan, ["b"], 5, 2, 20)
            expensive, same_cost = plan["exclusions"]
            self.assertEqual(expensive["reason"], "higher_spend")
            self.assertEqual(expensive["score_loss"], 0)
            self.assert_plan(expensive["alternative"], ["a"], 7, 0, 20)
            self.assertEqual(same_cost["reason"], "project_id_tiebreak")
            self.assertEqual(same_cost["score_loss"], 0)
            self.assert_plan(same_cost["alternative"], ["c"], 5, 2, 20)

    def test_missing_evidence_withholds_projects_from_both_policies(self):
        projects = demo_projects()
        projects[0]["ratings"]["severity"] = None
        del projects[0]["ratings"]["prior_investment_gap"]
        projects[1]["evidence_notes"] = " \t"
        result = simulate(projects, 1_000_000)
        self.assertEqual(
            result["needs_review"],
            [
                {
                    "project_id": "drain",
                    "status": "Needs review",
                    "missing_fields": ["evidence_notes"],
                },
                {
                    "project_id": "park",
                    "status": "Needs review",
                    "missing_fields": [
                        "ratings.severity",
                        "ratings.prior_investment_gap",
                    ],
                },
            ],
        )
        for policy, score in (("requests_plan", 25), ("need_plan", 50)):
            self.assert_plan(result[policy], ["lighting"], 300_000, 700_000, score)
            self.assertEqual(result[policy]["exclusions"], [])

    def test_absent_ratings_and_notes_prompt_review(self):
        project = proposal("park", 1, 10)
        del project["ratings"], project["evidence_notes"]
        result = simulate([project], 10)
        entry, = result["needs_review"]
        self.assertEqual(
            entry["missing_fields"],
            [
                "ratings.severity", "ratings.households_affected",
                "ratings.prior_investment_gap", "evidence_notes",
            ],
        )
        for policy in ("requests_plan", "need_plan"):
            self.assert_plan(result[policy], [], 0, 10, 0)

    def test_invalid_budgets(self):
        for budget in (-1, 700_000.0, "700000", True, False, None):
            with self.subTest(budget=budget):
                with self.assertRaisesRegex(ValueError, "budget_rupees"):
                    simulate(demo_projects(), budget)

    def test_invalid_project_fields(self):
        cases = [
            ("id", " "),
            ("cost_rupees", 0),
            ("cost_rupees", 1.5),
            ("request_count", -1),
            ("request_count", True),
            ("ratings", {"severity": 6}),
            ("ratings", {"households_affected": False}),
            ("ratings", []),
            ("evidence_notes", {}),
        ]
        for field, value in cases:
            with self.subTest(field=field, value=value):
                project = proposal("park", 1, 10)
                project[field] = value
                with self.assertRaisesRegex(ValueError, field):
                    simulate([project], 10)
        with self.assertRaisesRegex(ValueError, "duplicate project ID"):
            simulate([proposal("park", 1, 10), proposal("park", 2, 20)], 10)

    def test_empty_and_zero_score_plans_choose_no_projects(self):
        empty = simulate([], 10)
        zero = simulate([proposal("park", 2, 0, (0, 0, 0))], 10)
        for policy in ("requests_plan", "need_plan"):
            self.assert_plan(empty[policy], [], 0, 10, 0)
            self.assertEqual(empty[policy]["exclusions"], [])
            self.assert_plan(zero[policy], [], 0, 10, 0)
            entry, = zero[policy]["exclusions"]
            self.assertEqual(entry["reason"], "higher_spend")
            self.assertEqual(entry["score_loss"], 0)

    def test_supports_at_most_15_proposals(self):
        projects = [proposal(f"p{index:02}", 1, 1) for index in range(15)]
        result = simulate(projects, 15)
        ids = [project["id"] for project in projects]
        self.assert_plan(result["requests_plan"], ids, 15, 0, 15)
        self.assert_plan(result["need_plan"], ids, 15, 0, 300)
        projects.append(proposal("p15", 1, 1))
        with self.assertRaisesRegex(ValueError, "at most 15"):
            simulate(projects, 15)
