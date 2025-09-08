import request from "@/utils/request.js";

/**
 * 获取课程学生的树形控件的数据
 */
export const getCourseStudentTreeService = () => {
    return request.get('/teacher/score/courseStudentTree');
}

/**
 * 获取成绩统计信息
 */
export const getGradeStatisticsService = (courseId) => {
    return request.get('/teacher/data/gradeStatistics', { params: { courseId } });
}

/**
 * 获取各分数段学生分布
 */
export const getScoreDistributionService = (courseId) => {
    return request.get('/teacher/data/distribution', { params: { courseId } });
}

/**
 * 获取成绩排行榜（前10名）
 */
export const getTopStudentsService = (courseId) => {
    return request.get('/teacher/data/topStudents', { params: { courseId } });
}

/**
 * 获取需要关注的学生（成绩较低）
 */
export const getAtRiskStudentsService = (courseId) => {
    return request.get('/teacher/data/atRiskStudents', { params: { courseId } });
}
