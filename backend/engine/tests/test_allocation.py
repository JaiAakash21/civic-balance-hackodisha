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

    def test_budget_limits_winners_and_alternatives(self):
        result = simulate(demo_projects(), 699_999)
        for policy, score in (("requests_plan", 25), ("need_plan", 50)):
            with self.subTest(policy=policy):
                self.assert_plan(result[policy], ["lighting"], 300_000, 399_999, score)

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
            self.assert_plan(zero[policy], [], 0, 10, 0)

    def test_supports_at_most_15_proposals(self):
        projects = [proposal(f"p{index:02}", 1, 1) for index in range(15)]
        result = simulate(projects, 15)
        ids = [project["id"] for project in projects]
        self.assert_plan(result["requests_plan"], ids, 15, 0, 15)
        self.assert_plan(result["need_plan"], ids, 15, 0, 300)
        projects.append(proposal("p15", 1, 1))
        with self.assertRaisesRegex(ValueError, "at most 15"):
            simulate(projects, 15)
