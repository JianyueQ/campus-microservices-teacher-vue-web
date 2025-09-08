import request from "@/utils/request.js";

/**
 * 获取课程学生的树形控件的数据
 */
export const getCourseStudentTreeService = () => {
    return request.get('/teacher/score/courseStudentTree');
}

/**
 * 根据课程ID和学生ID获取成绩
 */
export const getGradeByCourseAndStudentService = (courseId, studentId) => {
    return request.get(`/teacher/score/getGrade/${courseId}/${studentId}`);
}

/**
 * 新增成绩
 */
export const addGradeService = (data) => {
    return request.post('/teacher/score/add', data);
}

/**
 * 更新成绩
 */
export const updateGradeService = (data) => {
    return request.put('/teacher/score/update', data);
}
