import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

import {
  findReview,
  getUserRatingForCourse,
  rateCourse,
  getCourseRatingSummary,
  getCourseRatingSummaries,
} from "./reviewService";

describe("reviewService", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  describe("rateCourse", () => {
    it("creates a new review", () => {
      const review = rateCourse(base.user.id, base.course.id, 4);

      expect(review.userId).toBe(base.user.id);
      expect(review.courseId).toBe(base.course.id);
      expect(review.rating).toBe(4);
    });

    it("updates an existing review instead of creating a duplicate", () => {
      rateCourse(base.user.id, base.course.id, 3);
      rateCourse(base.user.id, base.course.id, 5);

      const review = findReview(base.user.id, base.course.id);
      expect(review?.rating).toBe(5);

      const all = testDb.select().from(schema.courseReviews).all();
      expect(all).toHaveLength(1);
    });

    it("rejects ratings outside 1-5", () => {
      expect(() => rateCourse(base.user.id, base.course.id, 0)).toThrow();
      expect(() => rateCourse(base.user.id, base.course.id, 6)).toThrow();
      expect(() => rateCourse(base.user.id, base.course.id, 2.5)).toThrow();
    });
  });

  describe("getUserRatingForCourse", () => {
    it("returns null when the user hasn't rated the course", () => {
      expect(getUserRatingForCourse(base.user.id, base.course.id)).toBeNull();
    });

    it("returns the user's rating", () => {
      rateCourse(base.user.id, base.course.id, 4);
      expect(getUserRatingForCourse(base.user.id, base.course.id)).toBe(4);
    });
  });

  describe("getCourseRatingSummary", () => {
    it("returns null average and zero count with no reviews", () => {
      const summary = getCourseRatingSummary(base.course.id);
      expect(summary.average).toBeNull();
      expect(summary.count).toBe(0);
    });

    it("averages multiple reviews", () => {
      const otherUser = testDb
        .insert(schema.users)
        .values({
          name: "Other User",
          email: "other@example.com",
          role: schema.UserRole.Student,
        })
        .returning()
        .get();

      rateCourse(base.user.id, base.course.id, 4);
      rateCourse(otherUser.id, base.course.id, 2);

      const summary = getCourseRatingSummary(base.course.id);
      expect(summary.count).toBe(2);
      expect(summary.average).toBe(3);
    });
  });

  describe("getCourseRatingSummaries", () => {
    it("returns an empty map for an empty input", () => {
      expect(getCourseRatingSummaries([]).size).toBe(0);
    });

    it("batches summaries for multiple courses", () => {
      const otherCourse = testDb
        .insert(schema.courses)
        .values({
          title: "Other Course",
          slug: "other-course",
          description: "Another test course",
          instructorId: base.instructor.id,
          categoryId: base.category.id,
          status: schema.CourseStatus.Published,
        })
        .returning()
        .get();

      rateCourse(base.user.id, base.course.id, 5);

      const summaries = getCourseRatingSummaries([
        base.course.id,
        otherCourse.id,
      ]);

      expect(summaries.get(base.course.id)).toEqual({ average: 5, count: 1 });
      expect(summaries.get(otherCourse.id)).toBeUndefined();
    });
  });
});
