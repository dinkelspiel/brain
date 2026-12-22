<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class CalendarController extends Controller
{
    /**
     * Show the calendar.
     */
    public function index(): Response
    {
        return Inertia::render('calendar/index');
    }
}
