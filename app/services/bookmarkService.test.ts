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
  toggleBookmark,
  isLessonBookmarked,
  getBookmarkedLessonIds,
} from "./bookmarkService";

function createLesson(courseId: number) {
  const mod = testDb
    .insert(schema.modules)
    .values({ courseId, title: "Module 1", position: 1 })
    .returning()
    .get();

  return testDb
    .insert(schema.lessons)
    .values({ moduleId: mod.id, title: "Lesson 1", position: 1 })
    .returning()
    .get();
}

function createCourse() {
  const category = testDb
    .insert(schema.categories)
    .values({ name: "Design", slug: `design-${Date.now()}-${Math.random()}` })
    .returning()
    .get();

  return testDb
    .insert(schema.courses)
    .values({
      title: "Other Course",
      slug: `other-course-${Date.now()}-${Math.random()}`,
      description: "Another test course",
      instructorId: base.instructor.id,
      categoryId: category.id,
      status: schema.CourseStatus.Published,
    })
    .returning()
    .get();
}

describe("bookmarkService", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  describe("toggleBookmark", () => {
    it("creates a bookmark when none exists", () => {
      const lesson = createLesson(base.course.id);

      const result = toggleBookmark({
        userId: base.user.id,
        lessonId: lesson.id,
      });

      expect(result).toEqual({ bookmarked: true });
      expect(
        isLessonBookmarked({ userId: base.user.id, lessonId: lesson.id })
      ).toBe(true);
    });

    it("removes an existing bookmark", () => {
      const lesson = createLesson(base.course.id);

      toggleBookmark({ userId: base.user.id, lessonId: lesson.id });
      const result = toggleBookmark({
        userId: base.user.id,
        lessonId: lesson.id,
      });

      expect(result).toEqual({ bookmarked: false });
      expect(
        isLessonBookmarked({ userId: base.user.id, lessonId: lesson.id })
      ).toBe(false);
    });
  });

  describe("isLessonBookmarked", () => {
    it("returns false when no bookmark exists", () => {
      const lesson = createLesson(base.course.id);

      expect(
        isLessonBookmarked({ userId: base.user.id, lessonId: lesson.id })
      ).toBe(false);
    });

    it("does not leak bookmarks across users", () => {
      const lesson = createLesson(base.course.id);
      toggleBookmark({ userId: base.user.id, lessonId: lesson.id });

      expect(
        isLessonBookmarked({
          userId: base.instructor.id,
          lessonId: lesson.id,
        })
      ).toBe(false);
    });
  });

  describe("getBookmarkedLessonIds", () => {
    it("returns bookmarked lesson ids for a course", () => {
      const lessonA = createLesson(base.course.id);
      const lessonB = createLesson(base.course.id);

      toggleBookmark({ userId: base.user.id, lessonId: lessonA.id });

      const ids = getBookmarkedLessonIds({
        userId: base.user.id,
        courseId: base.course.id,
      });

      expect(ids).toEqual([lessonA.id]);
      expect(ids).not.toContain(lessonB.id);
    });

    it("does not include bookmarks from other courses", () => {
      const otherCourse = createCourse();
      const lessonInOtherCourse = createLesson(otherCourse.id);

      toggleBookmark({
        userId: base.user.id,
        lessonId: lessonInOtherCourse.id,
      });

      const ids = getBookmarkedLessonIds({
        userId: base.user.id,
        courseId: base.course.id,
      });

      expect(ids).toEqual([]);
    });

    it("returns an empty array when nothing is bookmarked", () => {
      createLesson(base.course.id);

      const ids = getBookmarkedLessonIds({
        userId: base.user.id,
        courseId: base.course.id,
      });

      expect(ids).toEqual([]);
    });
  });
});
