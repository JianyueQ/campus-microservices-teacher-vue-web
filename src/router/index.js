import {createRouter, createWebHistory} from 'vue-router'

//导入组件
import Notice from "@/views/notice/Notice.vue";
import index from "@/views/layout/index.vue";
import Login from "@/views/Login.vue";
import NotFound from "@/views/error/404.vue"
import AttendanceStatistics from "@/views/attendance/AttendanceStatistics.vue";
import UserManagement from "@/views/user/UserManagement.vue";
import CourseManagement from "@/views/course/CourseManagement.vue";
import ScoreManagement from "@/views/score/ScoreManagement.vue";
import ResourceManagement from "@/views/resource/ResourceManagement.vue";
import DataAnalysis from "@/views/analysis/DataAnalysis.vue";
import UserIndex from "@/views/userIndex/UserIndex.vue";
import AttendanceManagement from "@/views/attendance/AttendanceManagement.vue";


//定义路由关系
const routes = [
    {path: '/login', component: Login, meta: {title: '登录页'}},
    {
        //重定向路由redirect
        path: '/', component: index, redirect: '/notice', meta: {title: '首页', requiresAuth: true}, children: [
            {
                path: '/notice',
                component: Notice,
                meta: {title: '通知发布', requiresAuth: true}
            },
            {
                path: '/data', meta: {title: '数据管理', requiresAuth: true}, children: [
                    {   path: '/data/attendance',
                        component: AttendanceStatistics,
                        meta: {title: '考勤统计', requiresAuth: true}
                    },
                    {   path: '/data/dataAnalysis',
                        component: DataAnalysis,
                        meta: {title: '成绩分析', requiresAuth: true}
                    },
                ]
            },
            {
                path: '/userManagement',
                component: UserManagement,
                meta: {title: '学生管理', requiresAuth: true}
            },
            {
                path: '/course',
                component: CourseManagement,
                meta: {title: '课程管理', requiresAuth: true}
            },
            {   path: '/score',
                component: ScoreManagement,
                meta: {title: '成绩管理', requiresAuth: true}
            },
            {   path: '/resource',
                component: ResourceManagement,
                meta: {title: '资源管理', requiresAuth: true}
            },
            {   path: '/attendanceManagement',
                component: AttendanceManagement,
                meta: {title: '考勤管理', requiresAuth: true}
            },
            {
                path: '/user/index',
                component: UserIndex,
                meta: {title: '个人中心', requiresAuth: true}
            },
        ]
    },
    // 最后添加 404 页面路由
    {
        path: '/:pathMatch(.*)*',
        component: NotFound,
        meta: {title: '404'}
    }
];

//创建路由器
const router = createRouter({
    history: createWebHistory(),
    routes: routes,
})

//导出路由器
export default router
