import request from "@/utils/request";

/**
 * 分页查询考勤发起列表
 */
export const getAttendanceInitiateListService = (params) => {
    return request.get('/teacher/attendance/initiate/list', {params});
}

/**
 * 查询课程列表（用于左侧树形结构）
 */
export const getCourseListService = (params) => {
    return request.get('/teacher/course/courseList', {params});
}

/**
 * 发起考勤
 */
export const initiateAttendanceService = (data) => {
    return request.post('/teacher/attendance/start', data);
}

/**
 * 结束考勤
 */
export const endAttendanceService = (id) => {
    return request.put(`/teacher/attendance/end/${id}`);
}

/**
 * 获取进行中的考勤的剩余时间
 */
export const getAttendanceRemainingTimeService = (id) => {
    return request.get(`/teacher/attendance/remainingTime/${id}`);
}

/**
 * 获取已签到/未签到学生列表
 */
export const getAttendanceRecordListService = (params) => {
    return request.get('/teacher/attendance/studentList', {params});
}

/**
 * 更新学生考勤状态
 */
export const updateStudentAttendanceStatusService = (data) => {
    return request.put('/teacher/attendance/updateStatus', data);
}






/**
 * 获取考勤统计数据
 */
export const getAttendanceStatisticsService = (courseId) => {
    return request.get('/teacher/data/statistics', { params: { courseId } });
}

/**
 * 获取迟到学生列表
 */
export const getLateStudentsService = (courseId) => {
    return request.get('/teacher/data/lateStudents', { params: { courseId } });
}

/**
 * 获取未签到学生列表
 */
export const getAbsentStudentsService = (courseId) => {
    return request.get('/teacher/data/absentStudents', { params: { courseId } });
}

/**
 * 获取请假学生列表
 */
export const getLeaveStudentsService = (courseId) => {
    return request.get('/teacher/data/leaveStudents', { params: { courseId } });
}
