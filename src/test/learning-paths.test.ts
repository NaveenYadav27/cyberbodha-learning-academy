import { describe, expect, it } from "vitest";
import {
  LEARNING_DOMAINS,
  LEARNING_PATH_COURSES,
  getLearningPathCourseById,
  getLearningPathsByDomain,
  getTotalLearningHours,
} from "@/data/learning-paths";

describe("Learning Paths & Skill Discovery Dataset", () => {
  it("contains all 10 canonical courses with unique IDs", () => {
    expect(LEARNING_PATH_COURSES).toHaveLength(10);
    const ids = new Set(LEARNING_PATH_COURSES.map((c) => c.id));
    expect(ids.size).toBe(10);
    expect(ids).toContain("linux-fundamentals");
    expect(ids).toContain("networking-fundamentals");
    expect(ids).toContain("windows-active-directory");
    expect(ids).toContain("soc-analyst-foundation");
    expect(ids).toContain("security-operations");
    expect(ids).toContain("siem-log-analysis");
    expect(ids).toContain("ethical-hacking-foundation");
    expect(ids).toContain("ceh-v13-ai");
    expect(ids).toContain("grc-ai-mastery");
    expect(ids).toContain("cyberark-pam-ai");
  });

  it("organizes courses across all 8 Learning Domains", () => {
    expect(LEARNING_DOMAINS).toHaveLength(8);
    for (const domain of LEARNING_DOMAINS) {
      const courses = getLearningPathsByDomain(domain.id);
      expect(courses.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("resolves individual courses by ID and sums estimated hours", () => {
    const ceh = getLearningPathCourseById("ceh-v13-ai");
    expect(ceh?.estimatedHours).toBe(28);
    expect(ceh?.deepCourseSlug).toBe("ceh-v13-ai-ethical-hacking");
    expect(getTotalLearningHours()).toBe(293);
  });
});
