import {createRouter, createWebHistory} from 'vue-router'

//导入组件
import Notice from "@/views/notice/Notice.vue";
import index from "@/views/layout/index.vue";
import Login from "@/views/Login.vue";
import NotFound from "@/views/error/404.vue"
import AttendanceStatistics from "@/views/attendance/AttendanceStatistics.vue";
import StudentManagement from "@/views/StudentManagement/StudentManagement.vue";
import CourseManagement from "@/views/course/CourseManagement.vue";
import ScoreManagement from "@/views/score/ScoreManagement.vue";
import ResourceManagement from "@/views/resource/ResourceManagement.vue";
import DataAnalysis from "@/views/analysis/DataAnalysis.vue";
import UserIndex from "@/views/userIndex/UserIndex.vue";
import AttendanceManagement from "@/views/attendance/AttendanceManagement.vue";
// 导入token和用户信息store
import { useTokenStore } from '@/stores/token';
import { useUserInfoStore } from '@/stores/user';
import CourseClassManagement from "@/views/course/CourseClassManagement.vue";
import Qa from "@/views/qa/Qa.vue";
import Chat from "@/views/message/chat.vue";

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
                path: '/studentManagement',
                component: StudentManagement,
                meta: {title: '学生管理', requiresAuth: true}
            },
            {
                path: '/course',
                component: CourseManagement,
                meta: {title: '课程管理', requiresAuth: true}
            },
            {
                path: '/course/class',
                component: CourseClassManagement,
                meta: {title: '课程班级管理', requiresAuth: true}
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
                path: '/Qa',
                component: Qa,
                meta: {title: 'AI助手', requiresAuth: true}
            },
            {
                path: '/chat',
                component: Chat,
                meta: {title: '聊天', requiresAuth: true}
            },
            {
                path: '/StudentManagement/index',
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

// 添加导航守卫
router.beforeEach((to, from, next) => {
    // 如果访问的是登录页面，直接放行
    if (to.path === '/login') {
        next();
        return;
    }

    // 检查是否需要认证
    if (to.meta.requiresAuth) {
        const tokenStore = useTokenStore();
        const userInfoStore = useUserInfoStore();

        // 如果没有token或用户信息，跳转到登录页
        if (!tokenStore.token || !userInfoStore.info || Object.keys(userInfoStore.info).length === 0) {
            next('/login');
            return;
        }
    }

    // 其他情况正常放行
    next();
});

//导出路由器
export default router
